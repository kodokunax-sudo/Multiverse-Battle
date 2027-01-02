// Стандартный призыв стенда для JoJo-персонажей в боевых аренах.
(function () {
    "use strict";

    var STAND_PROFILES = Object.create(null);
    STAND_PROFILES["Игги (The Fool)"] = { stand: "The Fool", color: "#d4c0a1", speed: 1.08, damageFactor: 0.28, arenaDamageMult: 0.94, radius: 12, trait: "Песчаный щит: большой запас защиты" };
    STAND_PROFILES["Маунтин Тим"] = { stand: "Oh! Lonesome Me", color: "#c5b7a8", speed: 1.13, damageFactor: 0.34, arenaDamageMult: 0.96, radius: 10, trait: "Лассо: средний радиус перехвата" };
    STAND_PROFILES["Шигекиё Янгу (Шигечи)"] = { stand: "Harvest", color: "#ffd45e", speed: 1.06, damageFactor: 0.31, arenaDamageMult: 0.93, radius: 14, trait: "Рой Harvest: самый широкий хитбокс" };
    STAND_PROFILES["Хол Хорс (Emperor)"] = { stand: "Emperor", color: "#e4bb72", speed: 1.17, damageFactor: 0.36, arenaDamageMult: 0.97, radius: 10, trait: "Точная стрельба: упор на скорость" };
    STAND_PROFILES["Н'Дул (Geb)"] = { stand: "Geb", color: "#4b8cce", speed: 1.04, damageFactor: 0.22, arenaDamageMult: 0.91, radius: 13, trait: "Водяной щит: сильное поглощение урона" };
    STAND_PROFILES["Коити Хиросэ (Echoes Act 1)"] = { stand: "Echoes ACT 1", color: "#a9f1cf", speed: 1.09, damageFactor: 0.37, arenaDamageMult: 0.96, radius: 11, trait: "Звуковая волна: лёгкий разгон" };
    STAND_PROFILES["Пески (Beach Boy)"] = { stand: "Beach Boy", color: "#d6a56f", speed: 1.11, damageFactor: 0.26, arenaDamageMult: 0.95, radius: 13, trait: "Леска: расширенная зона перехвата" };
    STAND_PROFILES["Векапипо (Wrecking Ball)"] = { stand: "Wrecking Ball", color: "#b6e4ee", speed: 1.03, damageFactor: 0.24, arenaDamageMult: 0.98, radius: 12, trait: "Стальные шары: плотная защита" };
    STAND_PROFILES["Кейчо Нидзимура (Bad Company)"] = { stand: "Bad Company", color: "#8bc6a4", speed: 1.07, damageFactor: 0.19, arenaDamageMult: 0.92, radius: 14, trait: "Армия мини-солдаты: большой радиус" };
    STAND_PROFILES["Акира Отоиси (Red Hot Chili Pepper)"] = { stand: "Red Hot Chili Pepper", color: "#ffdc48", speed: 1.24, damageFactor: 0.37, arenaDamageMult: 0.98, radius: 9, trait: "Электрический разряд: максимальная скорость" };
    STAND_PROFILES["Джозеф Джостар (часть 3: Hermit Purple)"] = { stand: "Hermit Purple", color: "#9b69cc", speed: 1.12, damageFactor: 0.25, arenaDamageMult: 0.95, radius: 13, trait: "Лозы: широкая защита" };
    STAND_PROFILES["Нориаки Какёин (Hierophant Green)"] = { stand: "Hierophant Green", color: "#48d9a0", speed: 1.1, damageFactor: 0.29, arenaDamageMult: 0.93, radius: 12, trait: "Изумрудный барьер: сбалансированный щит" };
    STAND_PROFILES["Жан-Пьер Польнарефф (Silver Chariot)"] = { stand: "Silver Chariot", color: "#c8d8e8", speed: 1.27, damageFactor: 0.38, arenaDamageMult: 0.98, radius: 9, trait: "Рапира: быстрый стенд и узкий хитбокс" };
    STAND_PROFILES["Мухаммед Абдул (Magician's Red)"] = { stand: "Magician's Red", color: "#ff6845", speed: 1.08, damageFactor: 0.23, arenaDamageMult: 0.92, radius: 12, trait: "Пламя: усиленное поглощение урона" };
    STAND_PROFILES["Пет Шоп (Horus)"] = { stand: "Horus", color: "#a9eaff", speed: 1.16, damageFactor: 0.21, arenaDamageMult: 0.94, radius: 11, trait: "Ледяной панцирь: крепкая защита" };
    STAND_PROFILES["Окуясу Нидзимура (The Hand)"] = { stand: "The Hand", color: "#8c87ff", speed: 1.05, damageFactor: 0.18, arenaDamageMult: 0.91, radius: 13, trait: "Стирание пространства: блокирует много урона" };
    STAND_PROFILES["Коити Хиросэ (Echoes Act 3)"] = { stand: "Echoes ACT 3", color: "#c8ff7a", speed: 1.07, damageFactor: 0.2, arenaDamageMult: 0.92, radius: 12, trait: "3 FREEZE: тяжёлый защитный стенд" };
    STAND_PROFILES["Юкако Ямагиси (Love Deluxe)"] = { stand: "Love Deluxe", color: "#e98ecb", speed: 1.14, damageFactor: 0.3, arenaDamageMult: 0.96, radius: 13, trait: "Волосы: увеличенная зона стенда" };
    STAND_PROFILES["Гвидо Миста (Sex Pistols)"] = { stand: "Sex Pistols", color: "#ffb3c9", speed: 1.22, damageFactor: 0.35, arenaDamageMult: 0.97, radius: 10, trait: "Пули: скорость и точное прикрытие" };
    STAND_PROFILES["Наранча Гирга (Aerosmith)"] = { stand: "Aerosmith", color: "#f6a54c", speed: 1.2, damageFactor: 0.32, arenaDamageMult: 0.96, radius: 11, trait: "Радар: скорость для уклонения" };
    STAND_PROFILES["Триш Уна (Spice Girl)"] = { stand: "Spice Girl", color: "#ff75ad", speed: 1.12, damageFactor: 0.22, arenaDamageMult: 0.93, radius: 12, trait: "Упругость: прочная защита" };
    STAND_PROFILES["Просчутто (The Grateful Dead)"] = { stand: "The Grateful Dead", color: "#b5a58f", speed: 1.05, damageFactor: 0.17, arenaDamageMult: 0.9, radius: 12, trait: "Старение: максимально плотный щит" };
    STAND_PROFILES["Гьяччо (White Album)"] = { stand: "White Album", color: "#bdeaff", speed: 1.08, damageFactor: 0.16, arenaDamageMult: 0.9, radius: 13, trait: "Ледяная броня: один из лучших блоков урона" };
    STAND_PROFILES["Эрмес Костелло (Kiss)"] = { stand: "Kiss", color: "#ee7f6e", speed: 1.15, damageFactor: 0.27, arenaDamageMult: 0.94, radius: 12, trait: "Дубликаты: широкий защитный хитбокс" };
    STAND_PROFILES["Foo Fighters (F.F.)"] = { stand: "Foo Fighters", color: "#72f0cf", speed: 1.13, damageFactor: 0.25, arenaDamageMult: 0.92, radius: 11, trait: "Планктон: устойчивость и скорость" };
    STAND_PROFILES["Эмпорио Алниньо"] = { stand: "Burning Down the House", color: "#a4b8ff", speed: 1.1, damageFactor: 0.33, arenaDamageMult: 0.95, radius: 10, trait: "Призрачная комната: быстрый отклик" };
    STAND_PROFILES["Хот Пэнтс"] = { stand: "Cream Starter", color: "#f4bfd5", speed: 1.16, damageFactor: 0.28, arenaDamageMult: 0.94, radius: 12, trait: "Лечебный спрей: усиленная зона защиты" };
    STAND_PROFILES["Сэндмен (In a Silent Way)"] = { stand: "In a Silent Way", color: "#cfbd86", speed: 1.26, damageFactor: 0.37, arenaDamageMult: 0.98, radius: 9, trait: "Звуковая скорость: быстрое движение" };
    STAND_PROFILES["Ясухо Хиросэ (Paisley Park)"] = { stand: "Paisley Park", color: "#79e2d2", speed: 1.18, damageFactor: 0.31, arenaDamageMult: 0.95, radius: 11, trait: "Навигация: скорость и средняя защита" };
    STAND_PROFILES["Драгона Джостар"] = { stand: "Smooth Operators", color: "#f3a3d2", speed: 1.19, damageFactor: 0.24, arenaDamageMult: 0.93, radius: 12, trait: "Коррекция тела: прочный стенд" };
    STAND_PROFILES["Усаги Алохаоэ"] = { stand: "The Matte Kudasai", color: "#e5d5ff", speed: 1.11, damageFactor: 0.34, arenaDamageMult: 0.96, radius: 10, trait: "Копирование: лёгкое и быстрое прикрытие" };
    STAND_PROFILES["Ринго Роудэгейн (Mandom)"] = { stand: "Mandom", color: "#d8ad79", speed: 1.14, damageFactor: 0.23, arenaDamageMult: 0.93, radius: 11, trait: "Возврат времени: сильнее снижает урон" };
    STAND_PROFILES["Ванилла Айс (Cream)"] = { stand: "Cream", color: "#9d9dbb", speed: 1.08, damageFactor: 0.19, arenaDamageMult: 0.91, radius: 13, trait: "Пустота: большой щит с сильным блоком" };
    STAND_PROFILES["Рохан Кишибэ (Heaven's Door)"] = { stand: "Heaven's Door", color: "#f1dc73", speed: 1.13, damageFactor: 0.29, arenaDamageMult: 0.95, radius: 10, trait: "Запись: ускоренная реакция" };
    STAND_PROFILES["Бруно Буччеллати (Sticky Fingers)"] = { stand: "Sticky Fingers", color: "#80d6dc", speed: 1.17, damageFactor: 0.26, arenaDamageMult: 0.94, radius: 12, trait: "Молнии-застёжки: расширенная защита" };
    STAND_PROFILES["Леоне Аббаккио (Moody Blues)"] = { stand: "Moody Blues", color: "#8797e5", speed: 1.05, damageFactor: 0.32, arenaDamageMult: 0.96, radius: 11, trait: "Повторение: равномерная защита" };
    STAND_PROFILES["Ризотто Неро (Metallica)"] = { stand: "Metallica", color: "#bbc5d0", speed: 1.09, damageFactor: 0.18, arenaDamageMult: 0.91, radius: 13, trait: "Железо: мощное поглощение урона" };
    STAND_PROFILES["Нарцисо Анасуй (Diver Down)"] = { stand: "Diver Down", color: "#f0a4aa", speed: 1.16, damageFactor: 0.21, arenaDamageMult: 0.92, radius: 12, trait: "Внутренний удар: плотный защитный контур" };
    STAND_PROFILES["Диего Брандо (Scary Monsters)"] = { stand: "Scary Monsters", color: "#e0c27b", speed: 1.23, damageFactor: 0.3, arenaDamageMult: 0.95, radius: 11, trait: "Динозавр: высокая скорость" };
    STAND_PROFILES["Винегар Доппио"] = { stand: "Epitaph", color: "#bc8fff", speed: 1.12, damageFactor: 0.2, arenaDamageMult: 0.92, radius: 12, trait: "Предвидение: снижает получаемый урон" };
    STAND_PROFILES["Джонни Джостар (Tusk Act 2)"] = { stand: "Tusk ACT 2", color: "#87c4ff", speed: 1.14, damageFactor: 0.24, arenaDamageMult: 0.94, radius: 11, trait: "Спираль: быстрый и плотный хитбокс" };
    STAND_PROFILES["Рай Маме́дзуку (Doggy Style)"] = { stand: "Doggy Style", color: "#a6c1a0", speed: 1.09, damageFactor: 0.27, arenaDamageMult: 0.95, radius: 13, trait: "Разделение тела: широкий защитный контур" };
    STAND_PROFILES["Пако Лабурентес (The Hustle)"] = { stand: "The Hustle", color: "#e7b36d", speed: 1.12, damageFactor: 0.22, arenaDamageMult: 0.93, radius: 11, trait: "Мышечная броня: стенд хорошо гасит удары" };
    STAND_PROFILES["Джодио Джостар (November Rain)"] = { stand: "November Rain", color: "#9a9eea", speed: 1.18, damageFactor: 0.25, arenaDamageMult: 0.94, radius: 12, trait: "Тяжёлые капли: большая зона перехвата" };
    STAND_PROFILES["Йошикаге Кира (JoJolion)"] = { stand: "Killer Queen (JoJolion)", color: "#ffa7a7", speed: 1.1, damageFactor: 0.19, arenaDamageMult: 0.91, radius: 12, trait: "Взрывной щит: сильная защита" };
    STAND_PROFILES["Джошу Хигашиката (Nut King Call)"] = { stand: "Nut King Call", color: "#c6a4e8", speed: 1.06, damageFactor: 0.28, arenaDamageMult: 0.95, radius: 12, trait: "Болты: стойкий хитбокс" };
    STAND_PROFILES["ДИО (The World, часть 3)"] = { stand: "The World", color: "#fff0a8", speed: 1.16, damageFactor: 0.2, arenaDamageMult: 0.92, radius: 12, trait: "Остановка: крепкий защитный стенд" };
    STAND_PROFILES["Джотаро Куджо (часть 3: Star Platinum)"] = { stand: "Star Platinum", color: "#c5a2ff", speed: 1.15, damageFactor: 0.17, arenaDamageMult: 0.9, radius: 13, trait: "Точный удар: сильное поглощение урона" };
    STAND_PROFILES["Джотаро Куджо (часть 4)"] = { stand: "Star Platinum: The World", color: "#c5a2ff", speed: 1.19, damageFactor: 0.21, arenaDamageMult: 0.92, radius: 12, trait: "Остановка времени: скорость и защита" };
    STAND_PROFILES["Джоске Хигашиката (часть 4: Crazy Diamond)"] = { stand: "Crazy Diamond", color: "#f29aa9", speed: 1.12, damageFactor: 0.23, arenaDamageMult: 0.93, radius: 13, trait: "Восстановление: широкий защитный контур" };
    STAND_PROFILES["Йошикаге Кира (часть 4: Killer Queen)"] = { stand: "Killer Queen", color: "#fa95b8", speed: 1.13, damageFactor: 0.18, arenaDamageMult: 0.91, radius: 12, trait: "Первая бомба: очень сильный блок урона" };
    STAND_PROFILES["Джорно Джованна (Gold Experience)"] = { stand: "Gold Experience", color: "#e9cb54", speed: 1.0, damageFactor: 0.4, arenaDamageMult: 1.0, radius: 15, trait: "Жизненная энергия: восстановление и ускорение" };
    STAND_PROFILES["Дьяволо (King Crimson)"] = { stand: "King Crimson", color: "#d987ad", speed: 1.21, damageFactor: 0.2, arenaDamageMult: 0.91, radius: 11, trait: "Стирание времени: быстрый уход от атак" };
    STAND_PROFILES["Джолин Куджо (Stone Free)"] = { stand: "Stone Free", color: "#83e1de", speed: 1.17, damageFactor: 0.23, arenaDamageMult: 0.93, radius: 12, trait: "Нити: широкий контур защиты" };
    STAND_PROFILES["Уэзер Репорт (часть 6)"] = { stand: "Weather Report", color: "#9de8ef", speed: 1.13, damageFactor: 0.22, arenaDamageMult: 0.93, radius: 13, trait: "Погода: расширенная область перехвата" };
    STAND_PROFILES["Энрико Пуччи (Whitesnake)"] = { stand: "Whitesnake", color: "#d1c8ff", speed: 1.1, damageFactor: 0.19, arenaDamageMult: 0.91, radius: 12, trait: "Извлечение дисков: сильная защита" };
    STAND_PROFILES["Джироламо Джеппели (Gyro Zeppeli)"] = { stand: "Ball Breaker", color: "#d8c08a", speed: 1.2, damageFactor: 0.29, arenaDamageMult: 0.95, radius: 10, trait: "Золотое вращение: высокая скорость" };
    STAND_PROFILES["Джонни Джостар (Tusk Act 3)"] = { stand: "Tusk ACT 3", color: "#8ac4ff", speed: 1.18, damageFactor: 0.22, arenaDamageMult: 0.92, radius: 12, trait: "Пространственные отверстия: защита + скорость" };
    STAND_PROFILES["Фанни Валентайн (D4C)"] = { stand: "Dirty Deeds Done Dirt Cheap", color: "#e7a8b7", speed: 1.13, damageFactor: 0.18, arenaDamageMult: 0.91, radius: 13, trait: "Параллельные миры: очень крепкий стенд" };
    STAND_PROFILES["Джоске Хигашиката (JoJolion: Soft & Wet)"] = { stand: "Soft & Wet", color: "#91c9e8", speed: 1.17, damageFactor: 0.21, arenaDamageMult: 0.92, radius: 12, trait: "Пузырьки: снижение урона и разгон" };
    STAND_PROFILES["Джобин Хигашиката (Speed King)"] = { stand: "Speed King", color: "#f59b5f", speed: 1.22, damageFactor: 0.27, arenaDamageMult: 0.94, radius: 10, trait: "Тепло: скоростной стенд" };
    STAND_PROFILES["Диего Брандо (The World)"] = { stand: "The World (Diego)", color: "#e5edff", speed: 1.25, damageFactor: 0.23, arenaDamageMult: 0.92, radius: 11, trait: "Альтернативная остановка: высокий разгон" };
    STAND_PROFILES["Энрико Пуччи (C-Moon)"] = { stand: "C-Moon", color: "#99c9ff", speed: 1.17, damageFactor: 0.19, arenaDamageMult: 0.91, radius: 13, trait: "Гравитация: широкая зона и мощный блок" };
    STAND_PROFILES["Джонни Джостар (Tusk Act 1)"] = { stand: "Tusk ACT 1", color: "#9dbdfd", speed: 1.08, damageFactor: 0.31, arenaDamageMult: 0.96, radius: 10, trait: "Спираль I: лёгкое ускорение" };
    // GER uses its own permanent Golden Heart AI in gold_experience.js, not the generic stand toggle.
    STAND_PROFILES["Тору (Wonder of U)"] = { stand: "Wonder of U", color: "#c8b2e6", speed: 1.07, damageFactor: 0.17, arenaDamageMult: 0.9, radius: 14, trait: "Катастрофа: защита и максимальный радиус" };

    var state = window.__mbStandUserState || {
        active: false,
        cardName: null,
        info: null,
        restoreSpeed: null,
        originalSpeed: null,
        contextType: null,
        lastRegenAt: 0,
        johnnyHorseMounted: false,
        johnnyHorseCardName: null,
        johnnyHorseContextType: null,
        johnnyHorseOriginalSpeed: null,
        johnnyHorseSetSpeed: null,
        johnnyHorseSummon: null,
        johnnyHorseMountedHp: 60,
        johnnyHorseDead: false,
        johnnyHorseSummonReadyAt: 0,
        johnnyHorseFightActive: false,
        johnnyHorseCurrentSpeed: 2,
        johnnyHorseMoveStartedAt: 0,
        johnnyHorseLastMovedAt: 0,
        johnnyHorseLastMoveX: null,
        johnnyHorseLastMoveY: null,
        johnnyHorseGaitPhase: 0,
        johnnyHorseGaitLastTickAt: 0
    };
    window.__mbStandUserState = state;
    if (typeof state.johnnyHorseMounted !== "boolean") state.johnnyHorseMounted = false;
    if (typeof state.johnnyHorseCardName === "undefined") state.johnnyHorseCardName = null;
    if (typeof state.johnnyHorseContextType === "undefined") state.johnnyHorseContextType = null;
    if (typeof state.johnnyHorseOriginalSpeed === "undefined") state.johnnyHorseOriginalSpeed = null;
    if (typeof state.johnnyHorseSetSpeed === "undefined") state.johnnyHorseSetSpeed = null;
    if (typeof state.johnnyHorseSummon === "undefined") state.johnnyHorseSummon = null;
    if (!Number.isFinite(Number(state.johnnyHorseMountedHp))) state.johnnyHorseMountedHp = 60;
    state.johnnyHorseMountedHp = Math.max(0, Math.min(60, Number(state.johnnyHorseMountedHp) || 0));
    if (typeof state.johnnyHorseDead !== "boolean") state.johnnyHorseDead = false;
    if (!Number.isFinite(Number(state.johnnyHorseSummonReadyAt))) state.johnnyHorseSummonReadyAt = 0;
    if (typeof state.johnnyHorseFightActive !== "boolean") state.johnnyHorseFightActive = false;
    if (!Number.isFinite(Number(state.johnnyHorseCurrentSpeed))) state.johnnyHorseCurrentSpeed = 2;
    if (!Number.isFinite(Number(state.johnnyHorseMoveStartedAt))) state.johnnyHorseMoveStartedAt = 0;
    if (!Number.isFinite(Number(state.johnnyHorseLastMovedAt))) state.johnnyHorseLastMovedAt = 0;
    if (!Number.isFinite(Number(state.johnnyHorseLastMoveX))) state.johnnyHorseLastMoveX = null;
    if (!Number.isFinite(Number(state.johnnyHorseLastMoveY))) state.johnnyHorseLastMoveY = null;
    if (!Number.isFinite(Number(state.johnnyHorseGaitPhase))) state.johnnyHorseGaitPhase = 0;
    if (!Number.isFinite(Number(state.johnnyHorseGaitLastTickAt))) state.johnnyHorseGaitLastTickAt = 0;
    var JOHNNY_HORSE_SUMMON_COOLDOWN_MS = 5000;
    var JOHNNY_HORSE_START_SPEED = 2;
    var JOHNNY_HORSE_TOP_SPEED = 5;
    var JOHNNY_HORSE_ACCELERATION_MS = 3000;
    var JOHNNY_HORSE_STOP_GRACE_MS = 120;
    var JOHNNY_HORSE_APPROACH_MODEL = "Model/Без названия28_20270101220901.png";
    var JOHNNY_HORSE_WHISTLE_SOUND = "sound/authentic-sound-effects-whistle-man-1798880036116-48t8t-trimmed.mp3";
    var JOHNNY_HORSE_HOOF_SOUND = "sound/topot-kopyt-loshadi-1798879989150-jhto2-trimmed.mp3";
    var JOHNNY_HORSE_WHISTLE_MS = 1000;
    var JOHNNY_HORSE_MAX_HP = 60;
    var JOHNNY_HORSE_REGEN_PER_SECOND = 2;
    var johnnyHorseApproachImage = null;
    function johnnyHorseVolume(multiplier) {
        var volume = 1;
        try {
            if (typeof arenaSettings !== "undefined" && arenaSettings) {
                if (Number.isFinite(Number(arenaSettings.volume))) volume *= Math.max(0, Math.min(1, Number(arenaSettings.volume)));
                if (Number.isFinite(Number(arenaSettings.soundVolume))) volume *= Math.max(0, Math.min(1, Number(arenaSettings.soundVolume)));
            }
        } catch (e) {}
        return Math.max(0, Math.min(1, volume * multiplier));
    }
    function playJohnnyHorseWhistle() {
        try {
            if (!window.__mbJohnnyHorseWhistleAudio) {
                window.__mbJohnnyHorseWhistleAudio = new Audio(JOHNNY_HORSE_WHISTLE_SOUND);
                window.__mbJohnnyHorseWhistleAudio.preload = "auto";
            }
            var audio = window.__mbJohnnyHorseWhistleAudio;
            audio.pause(); audio.currentTime = 0; audio.loop = false;
            audio.volume = johnnyHorseVolume(0.62);
            var play = audio.play(); if (play && play.catch) play.catch(function () {});
        } catch (e) {}
    }
    function startJohnnyHorseHoofSound() {
        try {
            if (!window.__mbJohnnyHorseHoofAudio) {
                window.__mbJohnnyHorseHoofAudio = new Audio(JOHNNY_HORSE_HOOF_SOUND);
                window.__mbJohnnyHorseHoofAudio.preload = "auto";
            }
            var audio = window.__mbJohnnyHorseHoofAudio;
            audio.pause(); audio.currentTime = 0; audio.loop = true;
            audio.volume = johnnyHorseVolume(0.16);
            audio.playbackRate = 1;
            var play = audio.play(); if (play && play.catch) play.catch(function () {});
        } catch (e) {}
    }
    function updateJohnnyHorseHoofSound(isGalloping, speed) {
        try {
            var audio = window.__mbJohnnyHorseHoofAudio;
            if (!isGalloping) {
                if (audio && !audio.paused) stopJohnnyHorseHoofSound();
                return;
            }
            if (!audio || audio.paused) startJohnnyHorseHoofSound();
            audio = window.__mbJohnnyHorseHoofAudio;
            if (!audio) return;
            var normalizedSpeed = Math.max(0, Math.min(1,
                (Number(speed) - JOHNNY_HORSE_START_SPEED) /
                (JOHNNY_HORSE_TOP_SPEED - JOHNNY_HORSE_START_SPEED)));
            audio.playbackRate = 0.82 + normalizedSpeed * 0.62;
            audio.volume = johnnyHorseVolume(0.16 + normalizedSpeed * 0.045);
        } catch (e) {}
    }
    function stopJohnnyHorseHoofSound() {
        try {
            var audio = window.__mbJohnnyHorseHoofAudio;
            if (audio) { audio.pause(); audio.currentTime = 0; audio.loop = false; }
        } catch (e) {}
    }

    function mainCard() {
        return typeof window.getMainCard === "function" ? window.getMainCard() : null;
    }

    function isJohnnyHorseCard(card) {
        return !!(card && String(card.name || "") === "Джонни Джостар (Tusk Act 4)");
    }

    function deactivateJohnnyHorse() {
        state.johnnyHorseSummon = null;
        state.johnnyHorseMountedHp = JOHNNY_HORSE_MAX_HP;
        stopJohnnyHorseHoofSound();
        var setSpeed = state.johnnyHorseSetSpeed;
        var originalSpeed = Number(state.johnnyHorseOriginalSpeed);
        if (typeof setSpeed === "function" && Number.isFinite(originalSpeed) && originalSpeed > 0) {
            try { setSpeed(originalSpeed); } catch (e) {}
        }
        state.johnnyHorseMounted = false;
        state.johnnyHorseCurrentSpeed = JOHNNY_HORSE_START_SPEED;
        state.johnnyHorseMoveStartedAt = 0;
        state.johnnyHorseLastMovedAt = 0;
        state.johnnyHorseLastMoveX = null;
        state.johnnyHorseLastMoveY = null;
        state.johnnyHorseCardName = null;
        state.johnnyHorseContextType = null;
        state.johnnyHorseOriginalSpeed = null;
        state.johnnyHorseSetSpeed = null;
    }

    function syncJohnnyHorse(card) {
        if (!isJohnnyHorseCard(card)) return null;
        var ctxB = currentContext();
        if (!ctxB || typeof ctxB.getHeartSpeed !== "function" || typeof ctxB.setHeartSpeed !== "function") return null;
        var contextType = String(ctxB.type || "unknown");
        if (state.johnnyHorseMounted && typeof ctxB.setPlayerHp === "function" &&
            typeof ctxB.getPlayerHp === "function" && !ctxB._mbJohnnyHorseDamageSplitWrapped) {
            var originalHorseSetPlayerHp = ctxB.setPlayerHp;
            ctxB.setPlayerHp = function (nextHp) {
                var oldHp = Number(ctxB.getPlayerHp());
                var targetHp = Number(nextHp);
                if (state.johnnyHorseMounted && Number.isFinite(oldHp) && Number.isFinite(targetHp) && targetHp < oldHp) {
                    var incomingDamage = oldHp - targetHp;
                    var horseDamage = incomingDamage * 0.5;
                    state.johnnyHorseMountedHp = Math.max(0, Number(state.johnnyHorseMountedHp || 0) - horseDamage);
                    var playerTargetHp = oldHp - incomingDamage * 0.5;
                    originalHorseSetPlayerHp.call(ctxB, playerTargetHp);
                    if (state.johnnyHorseMountedHp <= 0) {
                        state.johnnyHorseMountedHp = 0;
                        state.johnnyHorseMounted = false;
                        state.johnnyHorseDead = true;
                        try { originalHorseSetPlayerHp.call(ctxB, playerTargetHp); } catch (e) {}
                        try { ctxB.setHeartSpeed(1); } catch (e) {}
                        stopJohnnyHorseHoofSound();
                        if (typeof window.showFloatingText === "function") window.showFloatingText("💔 КОНЬ ПОГИБ, ПРИНИМАЯ УДАРЫ ЗА ДЖОННИ.", "#ff7777");
                        if (typeof window.updateSuperButton === "function") window.updateSuperButton();
                    }
                    if (typeof window.updateSuperButton === "function") window.updateSuperButton();
                    return;
                }
                return originalHorseSetPlayerHp.call(ctxB, nextHp);
            };
            ctxB._mbJohnnyHorseDamageSplitWrapped = true;
        }
        if (state.johnnyHorseCardName &&
            (state.johnnyHorseCardName !== card.name || state.johnnyHorseContextType !== contextType)) {
            deactivateJohnnyHorse();
        }
        if (!state.johnnyHorseCardName) {
            var originalSpeed = Number(ctxB.getHeartSpeed());
            if (!Number.isFinite(originalSpeed) || originalSpeed <= 0) return null;
            state.johnnyHorseCardName = card.name;
            state.johnnyHorseContextType = contextType;
            state.johnnyHorseOriginalSpeed = originalSpeed;
            state.johnnyHorseSetSpeed = ctxB.setHeartSpeed;
            state.johnnyHorseMounted = false;
        }
        var wantedSpeed = state.johnnyHorseMounted
            ? Math.max(JOHNNY_HORSE_START_SPEED, Math.min(JOHNNY_HORSE_TOP_SPEED, Number(state.johnnyHorseCurrentSpeed) || JOHNNY_HORSE_START_SPEED))
            : (state.johnnyHorseSummon && state.johnnyHorseSummon.phase === "whistle" ? 0.1 : 1);
        var currentSpeed = Number(ctxB.getHeartSpeed());
        if (!Number.isFinite(currentSpeed) || Math.abs(currentSpeed - wantedSpeed) > 0.001) {
            try { ctxB.setHeartSpeed(wantedSpeed); } catch (e) { return null; }
        }
        return ctxB;
    }

    function beginJohnnyHorseDeparture(ctxB) {
        if (!ctxB || typeof ctxB.getHeartX !== "function" || typeof ctxB.getHeartY !== "function") return false;
        var x = Number(ctxB.getHeartX()), y = Number(ctxB.getHeartY());
        if (!Number.isFinite(x) || !Number.isFinite(y)) return false;

        // Choose the closest arena edge so the horse visibly runs away from Johnny.
        var clamp = function (value, min, max) { return Math.max(min, Math.min(max, value)); };
        var sideOffset = function (value) { return clamp(value + (Math.random() - 0.5) * 70, 28, 472); };
        var candidates = [
            { distance: Math.max(0, x), x: -72, y: sideOffset(y), dirX: -1 },
            { distance: Math.max(0, 400 - x), x: 472, y: sideOffset(y), dirX: 1 },
            { distance: Math.max(0, y), x: clamp(x + (x < 200 ? -34 : 34), 28, 372), y: -72, dirX: x < 200 ? -1 : 1 },
            { distance: Math.max(0, 500 - y), x: clamp(x + (x < 200 ? -34 : 34), 28, 372), y: 572, dirX: x < 200 ? -1 : 1 }
        ];
        candidates.sort(function (a, b) { return a.distance - b.distance; });
        var exit = candidates[0];
        var now = Date.now();
        var horseHp = Math.max(0, Math.min(JOHNNY_HORSE_MAX_HP,
            Number(state.johnnyHorseMountedHp) || 0));

        state.johnnyHorseMounted = false;
        state.johnnyHorseCurrentSpeed = JOHNNY_HORSE_START_SPEED;
        state.johnnyHorseMoveStartedAt = 0;
        state.johnnyHorseLastMovedAt = 0;
        state.johnnyHorseLastMoveX = null;
        state.johnnyHorseLastMoveY = null;
        state.johnnyHorseSummon = {
            phase: "departing",
            contextType: String(ctxB.type || "unknown"),
            startedAt: now,
            lastTickAt: now,
            animationStartedAt: now,
            x: x,
            y: y,
            targetX: exit.x,
            targetY: exit.y,
            hp: horseHp,
            maxHp: JOHNNY_HORSE_MAX_HP,
            lastRegenAt: now,
            lastDamageAt: 0,
            dirX: exit.dirX
        };
        try { ctxB.setHeartSpeed(1); } catch (e) {}
        startJohnnyHorseHoofSound();
        if (typeof window.showFloatingText === "function") {
            window.showFloatingText("🐎 ДЖОННИ ОТПУСКАЕТ КОНЯ · ОН УБЕГАЕТ · HP " + horseHp + "/" + JOHNNY_HORSE_MAX_HP, "#d9bd69");
        }
        if (typeof window.updateSuperButton === "function") window.updateSuperButton();
        return true;
    }

    function toggleJohnnyHorse() {
        var card = mainCard();
        var combat = inCombat();
        if (!combat.active || !isJohnnyHorseCard(card)) return;
        if (combat.arena && typeof arenaPhase !== "undefined" && arenaPhase === "attack") {
            if (typeof window.showFloatingText === "function") window.showFloatingText("⚔️ СНАЧАЛА ЗАКОНЧИ АТАКУ!", "#ffdd00");
            return;
        }
        var bossTestUltimate = !!(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate");
        if (!bossTestUltimate) {
            var hasMastery = combat.unique
                ? (typeof window.hasMasteryUniqueSuper !== "function" || window.hasMasteryUniqueSuper(card))
                : (typeof window.hasMasterySuper !== "function" || window.hasMasterySuper(card));
            if (!hasMastery) {
                if (typeof window.showFloatingText === "function") {
                    window.showFloatingText(combat.unique ? "Нужно мастерство 6★ для уникального босса!" : "Нужно мастерство 5★!", "#ff3333");
                }
                return;
            }
        }
        if (!state.johnnyHorseMounted && state.johnnyHorseDead) {
            if (typeof window.showFloatingText === "function") window.showFloatingText("💀 КОНЬ ПОГИБ. ДО КОНЦА БОЯ ЕГО НЕЛЬЗЯ ПРИЗВАТЬ.", "#ff7777");
            if (typeof window.updateSuperButton === "function") window.updateSuperButton();
            return;
        }
        var summonCooldownLeft = Number(state.johnnyHorseSummonReadyAt) - Date.now();
        if (!state.johnnyHorseMounted && !state.johnnyHorseSummon && summonCooldownLeft > 0) {
            if (typeof window.showFloatingText === "function") window.showFloatingText("⏳ КОНЬ ОТДЫХАЕТ · " + Math.ceil(summonCooldownLeft / 1000) + " СЕК.", "#d9bd69");
            if (typeof window.updateSuperButton === "function") window.updateSuperButton();
            return;
        }
        var ctxB = syncJohnnyHorse(card);
        if (!ctxB) {
            if (typeof window.showFloatingText === "function") window.showFloatingText("Не удалось переключить режим лошади.", "#ff7777");
            return;
        }
        if (state.johnnyHorseMounted) {
            if (!beginJohnnyHorseDeparture(ctxB)) {
                state.johnnyHorseMounted = false;
                state.johnnyHorseMountedHp = JOHNNY_HORSE_MAX_HP;
                ctxB.setHeartSpeed(1);
                if (typeof window.showFloatingText === "function") window.showFloatingText("🚶 ДЖОННИ СПЕШИЛСЯ · СКОРОСТЬ 1", "#b9d8f3");
            }
        } else {
            if (state.johnnyHorseSummon && state.johnnyHorseSummon.phase !== "recovering") {
                if (typeof window.showFloatingText === "function") window.showFloatingText("🐎 Конь уже скачет к тебе!", "#d9bd69");
                return;
            }
            // A horse that has already left the arena can be called back while recovering.
            if (state.johnnyHorseSummon && state.johnnyHorseSummon.phase === "recovering") {
                state.johnnyHorseSummon = null;
            }
            if (typeof ctxB.getHeartX !== "function" || typeof ctxB.getHeartY !== "function" ||
                typeof ctxB.setHeartX !== "function" || typeof ctxB.setHeartY !== "function") return;
            var playerX = Number(ctxB.getHeartX());
            var playerY = Number(ctxB.getHeartY());
            if (!Number.isFinite(playerX) || !Number.isFinite(playerY)) return;
            state.johnnyHorseMounted = false;
            var summonStartedAt = Date.now();
            state.johnnyHorseSummonReadyAt = summonStartedAt + JOHNNY_HORSE_SUMMON_COOLDOWN_MS;
            state.johnnyHorseSummon = {
                phase: "whistle", contextType: String(ctxB.type || "unknown"),
                startedAt: summonStartedAt, lastTickAt: summonStartedAt,
                playerX: playerX, playerY: playerY,
                x: null, y: null, hp: Math.max(0, Number(state.johnnyHorseMountedHp) || 0), maxHp: JOHNNY_HORSE_MAX_HP,
                lastDamageAt: 0, dirX: 1
            };
            ctxB.setHeartSpeed(0.1);
            ctxB.setHeartX(playerX); ctxB.setHeartY(playerY);
            playJohnnyHorseWhistle();
            if (typeof window.showFloatingText === "function") window.showFloatingText("📯 ДЖОННИ ЗОВЁТ КОНЯ...", "#d9bd69");
        }
        if (typeof window.updateSuperButton === "function") window.updateSuperButton();
    }

    function johnnyHorseTouchHazard(horse, action) {
        if (!action || typeof action !== "object" || action.active === false || action.disabled === true ||
            action.destroyed === true || action.visible === false || action.warning === true || action.isWarning === true) return false;
        var type = String(action.type || action.kind || "").toLowerCase();
        if (/warning|telegraph|particle|floating.?text|heal.?circle/.test(type)) return false;
        var x = Number(action.x), y = Number(action.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
        var radius = Math.max(5, Number(action.radius) || 0,
            Number(action.size) ? Number(action.size) * 0.5 : 0,
            Number(action.width) ? Number(action.width) * 0.3 : 0);
        var distance = Math.hypot(horse.x - x, horse.y - y);
        if (type === "ring" || type === "shockwave" || type.indexOf("shockwave") >= 0) {
            return Math.abs(distance - radius) < 22 + Math.max(3, Number(action.width) / 2 || 3);
        }
        return distance < 20 + radius;
    }

    function finishJohnnyHorseSummon(ctxB, message, color, horseDied) {
        state.johnnyHorseSummon = null;
        state.johnnyHorseMounted = false;
        if (horseDied === true) {
            state.johnnyHorseDead = true;
            state.johnnyHorseMountedHp = 0;
        } else {
            state.johnnyHorseMountedHp = Math.max(0, Math.min(JOHNNY_HORSE_MAX_HP,
                Number(state.johnnyHorseMountedHp) || 0));
        }
        stopJohnnyHorseHoofSound();
        try { if (ctxB && typeof ctxB.setHeartSpeed === "function") ctxB.setHeartSpeed(1); } catch (e) {}
        if (message && typeof window.showFloatingText === "function") window.showFloatingText(message, color || "#d9bd69");
        if (typeof window.updateSuperButton === "function") window.updateSuperButton();
    }

    function updateJohnnyHorseMountedSpeed(now) {
        if (!state.johnnyHorseMounted) return;
        var ctxM = currentContext();
        if (!ctxM || typeof ctxM.getHeartX !== "function" ||
            typeof ctxM.getHeartY !== "function" || typeof ctxM.setHeartSpeed !== "function") return;
        var x = Number(ctxM.getHeartX()), y = Number(ctxM.getHeartY());
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        if (state.johnnyHorseLastMoveX === null || state.johnnyHorseLastMoveY === null) {
            state.johnnyHorseLastMoveX = x;
            state.johnnyHorseLastMoveY = y;
            state.johnnyHorseCurrentSpeed = JOHNNY_HORSE_START_SPEED;
            try { ctxM.setHeartSpeed(state.johnnyHorseCurrentSpeed); } catch (e) {}
            return;
        }
        var distanceMoved = Math.hypot(x - state.johnnyHorseLastMoveX, y - state.johnnyHorseLastMoveY);
        state.johnnyHorseLastMoveX = x;
        state.johnnyHorseLastMoveY = y;
        var isMoving = distanceMoved > 0.2;
        if (isMoving) {
            if (!state.johnnyHorseMoveStartedAt ||
                now - Number(state.johnnyHorseLastMovedAt || 0) > JOHNNY_HORSE_STOP_GRACE_MS) {
                state.johnnyHorseMoveStartedAt = now;
            }
            state.johnnyHorseLastMovedAt = now;
            var acceleration = Math.max(0, Math.min(1,
                (now - state.johnnyHorseMoveStartedAt) / JOHNNY_HORSE_ACCELERATION_MS));
            state.johnnyHorseCurrentSpeed = JOHNNY_HORSE_START_SPEED +
                (JOHNNY_HORSE_TOP_SPEED - JOHNNY_HORSE_START_SPEED) * acceleration;
        } else if (!state.johnnyHorseLastMovedAt ||
            now - state.johnnyHorseLastMovedAt > JOHNNY_HORSE_STOP_GRACE_MS) {
            state.johnnyHorseMoveStartedAt = 0;
            state.johnnyHorseCurrentSpeed = JOHNNY_HORSE_START_SPEED;
        }
        var galloping = !!state.johnnyHorseLastMovedAt &&
            now - state.johnnyHorseLastMovedAt <= JOHNNY_HORSE_STOP_GRACE_MS;
        updateJohnnyHorseHoofSound(galloping, state.johnnyHorseCurrentSpeed);
        var gaitNow = now;
        var gaitDt = state.johnnyHorseGaitLastTickAt
            ? Math.max(0, Math.min(0.06, (gaitNow - state.johnnyHorseGaitLastTickAt) / 1000))
            : 0;
        state.johnnyHorseGaitLastTickAt = gaitNow;
        if (galloping) {
            var gaitFrequency = 1.65 + ((state.johnnyHorseCurrentSpeed - 2) / 3) * 1.55;
            state.johnnyHorseGaitPhase = (Number(state.johnnyHorseGaitPhase) || 0) +
                gaitDt * Math.PI * 2 * gaitFrequency;
        } else {
            state.johnnyHorseGaitPhase = 0;
        }
        try { ctxM.setHeartSpeed(state.johnnyHorseCurrentSpeed); } catch (e) {}
    }

    function updateJohnnyHorseSummon() {
        var now = Date.now();
        if (state.johnnyHorseMounted) {
            updateJohnnyHorseMountedSpeed(now);
            return;
        }
        var summon = state.johnnyHorseSummon;
        if (!summon) return;
        var ctxB = currentContext();
        if (!ctxB || String(ctxB.type || "unknown") !== summon.contextType ||
            !inCombat().active || !isJohnnyHorseCard(mainCard())) {
            deactivateJohnnyHorse();
            if (typeof window.updateSuperButton === "function") window.updateSuperButton();
            return;
        }
        var dt = Math.max(0.001, Math.min(0.05, (now - summon.lastTickAt) / 1000));
        summon.lastTickAt = now;
        if (summon.phase === "recovering") {
            var recoveryElapsed = Math.max(0, (now - Number(summon.lastRegenAt || now)) / 1000);
            summon.lastRegenAt = now;
            summon.hp = Math.min(JOHNNY_HORSE_MAX_HP,
                Math.max(0, Number(summon.hp) || 0) + JOHNNY_HORSE_REGEN_PER_SECOND * recoveryElapsed);
            state.johnnyHorseMountedHp = summon.hp;
            if (summon.hp >= JOHNNY_HORSE_MAX_HP) {
                state.johnnyHorseMountedHp = JOHNNY_HORSE_MAX_HP;
                state.johnnyHorseSummon = null;
                if (typeof window.showFloatingText === "function") window.showFloatingText("🐎 КОНЬ ОТДОХНУЛ И ВОССТАНОВИЛ 60 HP.", "#d9bd69");
                if (typeof window.updateSuperButton === "function") window.updateSuperButton();
            }
            return;
        }
        if (summon.phase === "whistle") {
            try {
                ctxB.setHeartSpeed(0.1);
                ctxB.setHeartX(summon.playerX); ctxB.setHeartY(summon.playerY);
            } catch (e) {}
            if (now - summon.startedAt >= JOHNNY_HORSE_WHISTLE_MS) {
                var edge = Math.floor(Math.random() * 4);
                if (edge === 0) { summon.x = -48; summon.y = 35 + Math.random() * 430; }
                else if (edge === 1) { summon.x = 448; summon.y = 35 + Math.random() * 430; }
                else if (edge === 2) { summon.x = 25 + Math.random() * 350; summon.y = -48; }
                else { summon.x = 25 + Math.random() * 350; summon.y = 548; }
                summon.phase = "approaching";
                summon.animationStartedAt = now;
                summon.hp = Math.max(0, Number(state.johnnyHorseMountedHp) || 0);
                try { ctxB.setHeartSpeed(1); } catch (e) {}
                startJohnnyHorseHoofSound();
                if (typeof window.showFloatingText === "function") window.showFloatingText("🐎 КОНЬ СКАЧЕТ К ДЖОННИ · " + summon.hp + "/" + JOHNNY_HORSE_MAX_HP + " HP", "#d9bd69");
                if (typeof window.updateSuperButton === "function") window.updateSuperButton();
            }
            return;
        }
        if (summon.phase !== "approaching" && summon.phase !== "departing") return;
        var px = Number(ctxB.getHeartX()), py = Number(ctxB.getHeartY());
        if (!Number.isFinite(px) || !Number.isFinite(py)) return;

        var leaving = summon.phase === "departing";
        var targetX = leaving ? Number(summon.targetX) : px;
        var targetY = leaving ? Number(summon.targetY) : py;
        if (!Number.isFinite(targetX) || !Number.isFinite(targetY)) return;
        var dx = targetX - summon.x, dy = targetY - summon.y;
        var distance = Math.hypot(dx, dy) || 1;
        summon.dirX = dx >= 0 ? 1 : -1;
        var horseSpeed = leaving ? 215 : 178;
        summon.x += dx / distance * horseSpeed * dt;
        summon.y += dy / distance * horseSpeed * dt;

        var lists = [];
        try { if (typeof ctxB.getAttacks === "function") lists.push(ctxB.getAttacks()); } catch (e) {}
        try { if (typeof ctxB.getCompanionThreats === "function") lists.push(ctxB.getCompanionThreats()); } catch (e) {}
        try { if (typeof ctxB.getBlasters === "function") lists.push(ctxB.getBlasters()); } catch (e) {}
        var hit = false;
        for (var li = 0; li < lists.length && !hit; li++) {
            var arr = lists[li];
            if (!Array.isArray(arr)) continue;
            for (var ai = 0; ai < arr.length; ai++) {
                if (johnnyHorseTouchHazard(summon, arr[ai])) { hit = true; break; }
            }
        }
        if (hit && now - summon.lastDamageAt >= 450) {
            summon.lastDamageAt = now;
            summon.hp = Math.max(0, summon.hp - 5);
            if (leaving) state.johnnyHorseMountedHp = summon.hp;
            summon.damageFlashUntil = now + 210;
            summon.damageFlashX = summon.x;
            summon.damageFlashY = summon.y;
            summon.damageFlashSeed = (Number(summon.damageFlashSeed) || 0) + 1;
            if (summon.hp <= 0) {
                var deathMessage = leaving
                    ? "💔 КОНЬ ПОГИБ, ПОКА УБЕГАЛ."
                    : "💔 КОНЬ ПОГИБ ПО ДОРОГЕ. ПРИЗЫВ НЕ УДАЛСЯ.";
                finishJohnnyHorseSummon(ctxB, deathMessage, "#ff7777", true);
                return;
            }
            if (typeof window.updateSuperButton === "function") window.updateSuperButton();
        }

        if (!leaving) {
            state.johnnyHorseMountedHp = Math.max(0, Math.min(JOHNNY_HORSE_MAX_HP, Number(summon.hp) || 0));
            var playerRadius = typeof ctxB.getHeartSize === "function" ? Math.max(9, Number(ctxB.getHeartSize()) || 14) : 14;
            if (Math.hypot(px - summon.x, py - summon.y) <= playerRadius + 21) {
                state.johnnyHorseMountedHp = Math.max(0, Math.min(JOHNNY_HORSE_MAX_HP,
                    Number(summon.hp) || 0));
                state.johnnyHorseSummon = null;
                state.johnnyHorseMounted = true;
                state.johnnyHorseCurrentSpeed = JOHNNY_HORSE_START_SPEED;
                state.johnnyHorseMoveStartedAt = 0;
                state.johnnyHorseLastMovedAt = 0;
                state.johnnyHorseLastMoveX = Number(ctxB.getHeartX());
                state.johnnyHorseLastMoveY = Number(ctxB.getHeartY());
                state.johnnyHorseGaitPhase = 0;
                state.johnnyHorseGaitLastTickAt = Date.now();
                stopJohnnyHorseHoofSound();
                try { ctxB.setHeartSpeed(JOHNNY_HORSE_START_SPEED); } catch (e) {}
                if (typeof window.showFloatingText === "function") window.showFloatingText("🐎 ДЖОННИ И КОНЬ ВОССОЕДИНИЛИСЬ · СТАРТОВАЯ СКОРОСТЬ 2", "#d9bd69");
                if (typeof window.updateSuperButton === "function") window.updateSuperButton();
            }
        } else if (Math.hypot(targetX - summon.x, targetY - summon.y) <= 18) {
            // The horse has now completely crossed the arena boundary. Only from this point
            // does its recovery timer start; it remains off-screen while healing.
            summon.x = targetX;
            summon.y = targetY;
            summon.phase = "recovering";
            summon.lastRegenAt = now;
            stopJohnnyHorseHoofSound();
            state.johnnyHorseMountedHp = Math.max(0, Math.min(JOHNNY_HORSE_MAX_HP, Number(summon.hp) || 0));
            if (typeof window.showFloatingText === "function") window.showFloatingText("🐎 КОНЬ УБЕЖАЛ ЗА ГРАНИЦЫ АРЕНЫ · ВОССТАНОВЛЕНИЕ 2 HP/СЕК.", "#d9bd69");
            if (typeof window.updateSuperButton === "function") window.updateSuperButton();
            return;
        }
    }

    window.MBJohnnyHorseIsMounted = function () {
        return state.johnnyHorseMounted === true;
    };

    var johnnyHorseMountedImage = null;
    window.MBDrawJohnnyHorseMounted = function (renderContext) {
        if (!renderContext || state.johnnyHorseMounted !== true) return;
        var ctxB = currentContext();
        if (!ctxB || typeof ctxB.getHeartX !== "function" || typeof ctxB.getHeartY !== "function") return;
        if (!johnnyHorseMountedImage) {
            johnnyHorseMountedImage = new Image();
            johnnyHorseMountedImage.decoding = "async";
            johnnyHorseMountedImage.src = encodeURI("Model/Без названия28_20261231152155.png");
        }
        var image = johnnyHorseMountedImage;
        if (!image.complete || !(Number(image.naturalWidth || image.width) > 0)) return;
        var x = Number(ctxB.getHeartX()), y = Number(ctxB.getHeartY());
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        var ratio = Number(image.naturalWidth) / Math.max(1, Number(image.naturalHeight));
        var drawH = 64;
        var drawW = drawH * ratio;
        if (drawW > 52) { drawW = 52; drawH = drawW / Math.max(0.25, ratio); }

        var now = Date.now();
        var currentSpeed = Math.max(JOHNNY_HORSE_START_SPEED,
            Math.min(JOHNNY_HORSE_TOP_SPEED, Number(state.johnnyHorseCurrentSpeed) || JOHNNY_HORSE_START_SPEED));
        var speedRatio = (currentSpeed - JOHNNY_HORSE_START_SPEED) /
            (JOHNNY_HORSE_TOP_SPEED - JOHNNY_HORSE_START_SPEED);
        var galloping = !!state.johnnyHorseLastMovedAt &&
            now - state.johnnyHorseLastMovedAt <= JOHNNY_HORSE_STOP_GRACE_MS;
        var phase = galloping ? Number(state.johnnyHorseGaitPhase || 0) : 0;
        var lift = galloping ? Math.pow(Math.max(0, Math.sin(phase)), 1.45) * (2.2 + speedRatio * 7.5) : 0;
        var landing = galloping ? Math.pow(Math.max(0, -Math.sin(phase)), 2.2) : 0;
        var bodyBob = galloping ? Math.sin(phase * 2) * (0.7 + speedRatio * 1.8) : 0;
        var bodyTilt = galloping ? Math.sin(phase) * (0.012 + speedRatio * 0.035) : 0;
        var bodyScaleX = galloping ? 1 + Math.cos(phase) * (0.012 + speedRatio * 0.026) : 1;
        var bodyScaleY = galloping ? 1 - landing * (0.025 + speedRatio * 0.065) + lift * 0.002 : 1;
        var bodyOffsetY = galloping ? -lift + bodyBob + landing * (0.7 + speedRatio * 1.5) : 0;

        renderContext.save();
        renderContext.translate(x, y + drawH * 0.34);
        renderContext.globalAlpha = galloping ? 0.19 : 0.15;
        renderContext.fillStyle = "#08090c";
        renderContext.beginPath();
        renderContext.ellipse(0, 0, drawW * (0.29 + speedRatio * 0.025), 3.2 + landing * 1.8, 0, 0, Math.PI * 2);
        renderContext.fill();
        renderContext.restore();

        renderContext.save();
        renderContext.translate(x, y + bodyOffsetY);
        renderContext.rotate(bodyTilt);
        renderContext.scale(bodyScaleX, bodyScaleY);
        renderContext.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH);
        renderContext.restore();

        if (galloping) {
            // Small dust bursts on the hoof impact beat; their strength scales with speed.
            var dustPower = (0.15 + speedRatio * 0.34) * landing;
            if (dustPower > 0.012) {
                renderContext.save();
                renderContext.globalAlpha = Math.min(0.55, dustPower);
                renderContext.fillStyle = "#d9c6a0";
                for (var dust = 0; dust < 3; dust++) {
                    var dustX = -drawW * (0.2 + dust * 0.11);
                    var dustY = drawH * 0.28 + dust * 1.5;
                    renderContext.beginPath();
                    renderContext.arc(x + dustX, y + dustY, 1.5 + dust * 1.1 + speedRatio * 2, 0, Math.PI * 2);
                    renderContext.fill();
                }
                renderContext.restore();
            }
            if (speedRatio > 0.62) {
                renderContext.save();
                renderContext.globalAlpha = (speedRatio - 0.62) * 0.35;
                renderContext.strokeStyle = "#e8d8ba";
                renderContext.lineWidth = 1;
                for (var streak = 0; streak < 2; streak++) {
                    var streakY = y + drawH * (0.16 + streak * 0.13);
                    renderContext.beginPath();
                    renderContext.moveTo(x - drawW * 0.48 - streak * 2, streakY);
                    renderContext.lineTo(x - drawW * 0.72 - streak * 4, streakY + 1.5);
                    renderContext.stroke();
                }
                renderContext.restore();
            }
        }

    };

    // Mounted horse HP belongs to the battle HUD, beside the player's own HP bar.
    window.MBDrawJohnnyHorseHud = function (renderContext, x, y, width, height, barOffset) {
        if (!renderContext || state.johnnyHorseMounted !== true) return false;
        var hp = Math.max(0, Math.min(JOHNNY_HORSE_MAX_HP, Number(state.johnnyHorseMountedHp) || 0));
        var ratio = hp / JOHNNY_HORSE_MAX_HP;
        var w = Math.max(80, Number(width) || 170);
        var h = Math.max(14, Number(height) || 18);
        var bx = Number(x) || 0, by = Number(y) || 0;
        var trackY = by + (Number.isFinite(Number(barOffset)) ? Number(barOffset) : 4);
        var trackX = bx + 5, trackW = Math.max(1, w - 10);
        var fillColor = ratio > 0.5 ? "#e5d078" : (ratio > 0.25 ? "#ffae43" : "#ff535d");
        renderContext.save();
        renderContext.fillStyle = "rgba(0,0,0,.82)";
        renderContext.fillRect(bx - 2, by - 2, w + 4, h + 4);
        renderContext.fillStyle = "#251b13";
        renderContext.fillRect(bx, by, w, h);
        renderContext.fillStyle = "#4b2525";
        renderContext.fillRect(trackX, trackY, trackW, 6);
        renderContext.fillStyle = fillColor;
        renderContext.fillRect(trackX, trackY, trackW * ratio, 6);
        renderContext.strokeStyle = "rgba(255,232,174,.9)";
        renderContext.lineWidth = 1;
        renderContext.strokeRect(bx, by, w, h);
        renderContext.font = "bold 9px monospace";
        renderContext.textAlign = "center";
        renderContext.textBaseline = "alphabetic";
        renderContext.fillStyle = "#fff1bd";
        renderContext.fillText("КОНЬ " + Math.ceil(hp) + "/60", bx + w / 2, by + h - 3);
        renderContext.restore();
        return true;
    };

    window.MBDrawJohnnyHorseArrival = function (renderContext) {
        var summon = state.johnnyHorseSummon;
        if (!renderContext || !summon || (summon.phase !== "approaching" && summon.phase !== "departing")) return;
        var current = currentContext();
        if (!current || String(current.type || "unknown") !== summon.contextType) return;
        if (!johnnyHorseApproachImage) {
            johnnyHorseApproachImage = new Image();
            johnnyHorseApproachImage.decoding = "async";
            johnnyHorseApproachImage.src = encodeURI(JOHNNY_HORSE_APPROACH_MODEL);
        }
        var img = johnnyHorseApproachImage;
        var loaded = img.complete && Number(img.naturalWidth || img.width) > 0;
        var dc = renderContext;
        var now = Date.now();
        var elapsed = Math.max(0, (now - Number(summon.animationStartedAt || summon.startedAt || now)) / 1000);

        // A visible gallop cycle: the horse rises, stretches, lands and leans forward.
        var gaitPhase = elapsed * Math.PI * 2 * 3.1;
        var stride = Math.sin(gaitPhase);
        var lift = Math.max(0, stride) * 7.5;
        var bodyBob = Math.sin(gaitPhase * 2) * 1.3;
        var bodyTilt = stride * 0.085;
        var bodyScaleX = 1 + Math.abs(stride) * 0.035;
        var bodyScaleY = 1 - Math.abs(stride) * 0.055;

        var w = 66, h = 46;
        if (loaded) {
            var ratio = Number(img.naturalWidth) / Math.max(1, Number(img.naturalHeight));
            w = 66;
            h = w / Math.max(0.25, ratio);
            if (h > 58) { h = 58; w = h * ratio; }
        } else {
            w = 42;
            h = 38;
        }

        dc.save();
        dc.translate(summon.x, summon.y);

        // The arrival PNG is front-facing, so mirroring it when moving right creates a doubled-looking silhouette.
        // Keep the same orientation in both directions.

        // Soft moving shadow and a few dust puffs make each landing readable.
        dc.save();
        dc.globalAlpha = 0.22 + (1 - lift / 7.5) * 0.12;
        dc.fillStyle = "#08090c";
        dc.beginPath();
        dc.ellipse(0, h * 0.43 + lift, w * (0.28 + lift * 0.012), 3.7, 0, 0, Math.PI * 2);
        dc.fill();
        dc.restore();

        for (var dustIndex = 0; dustIndex < 3; dustIndex++) {
            var dustPhase = (elapsed * 3.4 + dustIndex * 0.34) % 1;
            var dustAlpha = (1 - dustPhase) * 0.24;
            dc.save();
            dc.globalAlpha = dustAlpha;
            dc.fillStyle = "#c8b99a";
            dc.beginPath();
            dc.arc(-w * 0.42 - dustPhase * 10, h * 0.28 + dustPhase * 5, 1.5 + dustPhase * 2.1, 0, Math.PI * 2);
            dc.fill();
            dc.restore();
        }

        var damageRemaining = Math.max(0, Number(summon.damageFlashUntil || 0) - now);
        var damagePulse = damageRemaining > 0 ? damageRemaining / 210 : 0;
        dc.save();
        dc.translate(0, -lift + bodyBob);
        dc.rotate(bodyTilt);
        dc.scale(bodyScaleX, bodyScaleY);
        if (damagePulse > 0 && "filter" in dc) {
            dc.filter = "brightness(" + (1 + damagePulse * 1.25) + ") saturate(" + (1 - damagePulse * 0.45) + ")";
        }
        if (loaded) {
            dc.drawImage(img, -w / 2, -h / 2, w, h);
        } else {
            dc.font = "36px sans-serif";
            dc.textAlign = "center";
            dc.textBaseline = "middle";
            dc.fillText("🐎", 0, 0);
        }
        if (damagePulse > 0 && "filter" in dc) dc.filter = "none";
        dc.restore();

        if (damagePulse > 0) {
            var hitAge = 1 - damagePulse;
            dc.save();
            dc.translate(summon.x, summon.y - lift + bodyBob);
            dc.globalAlpha = damagePulse;
            dc.strokeStyle = "#fff4c2";
            dc.lineWidth = 2.2;
            dc.shadowColor = "#ffb84d";
            dc.shadowBlur = 12;
            dc.beginPath();
            dc.ellipse(0, 0, w * (0.32 + hitAge * 0.27), h * (0.28 + hitAge * 0.22), 0, 0, Math.PI * 2);
            dc.stroke();
            for (var sparkIndex = 0; sparkIndex < 6; sparkIndex++) {
                var sparkAngle = (Math.PI * 2 * sparkIndex / 6) + (Number(summon.damageFlashSeed) || 0) * 0.41;
                var innerR = 8 + hitAge * 5;
                var outerR = 15 + hitAge * 15;
                dc.beginPath();
                dc.moveTo(Math.cos(sparkAngle) * innerR, Math.sin(sparkAngle) * innerR);
                dc.lineTo(Math.cos(sparkAngle) * outerR, Math.sin(sparkAngle) * outerR);
                dc.stroke();
            }
            dc.restore();
        }
        dc.restore();

        // Clear HP plate above the moving horse, with both a numeric value and a large bar.
        var maxHp = Math.max(1, Number(summon.maxHp) || JOHNNY_HORSE_MAX_HP);
        var hp = Math.max(0, Math.min(maxHp, Number(summon.hp) || 0));
        var hpRatio = hp / maxHp;
        var plateW = 92, plateH = 27;
        var plateX = summon.x - plateW / 2;
        var plateY = summon.y - h / 2 - lift - 35;
        dc.save();
        dc.fillStyle = "rgba(10,12,17,.92)";
        dc.strokeStyle = "rgba(255,232,174,.88)";
        dc.lineWidth = 1.2;
        dc.beginPath();
        dc.moveTo(plateX + 6, plateY);
        dc.lineTo(plateX + plateW - 6, plateY);
        dc.quadraticCurveTo(plateX + plateW, plateY, plateX + plateW, plateY + 6);
        dc.lineTo(plateX + plateW, plateY + plateH - 6);
        dc.quadraticCurveTo(plateX + plateW, plateY + plateH, plateX + plateW - 6, plateY + plateH);
        dc.lineTo(plateX + 6, plateY + plateH);
        dc.quadraticCurveTo(plateX, plateY + plateH, plateX, plateY + plateH - 6);
        dc.lineTo(plateX, plateY + 6);
        dc.quadraticCurveTo(plateX, plateY, plateX + 6, plateY);
        dc.closePath();
        dc.fill();
        dc.stroke();

        dc.font = "900 10px Arial, sans-serif";
        dc.textAlign = "center";
        dc.textBaseline = "middle";
        dc.fillStyle = "#fff1bd";
        dc.fillText("КОНЬ · HP " + hp + "/" + maxHp, summon.x, plateY + 8);

        var barW = 70, barH = 5;
        var barX = summon.x - barW / 2, barY = plateY + 17;
        dc.fillStyle = "rgba(125,35,42,.95)";
        dc.fillRect(barX, barY, barW, barH);
        dc.fillStyle = hpRatio > 0.5 ? "#e5d078" : (hpRatio > 0.25 ? "#ffae43" : "#ff535d");
        dc.fillRect(barX, barY, barW * hpRatio, barH);
        dc.strokeStyle = "rgba(255,255,255,.78)";
        dc.lineWidth = 0.7;
        dc.strokeRect(barX, barY, barW, barH);
        dc.restore();
    };
    if (!window.__mbJohnnyHorseSummonTicker) {
        window.__mbJohnnyHorseSummonTicker = setInterval(updateJohnnyHorseSummon, 16);
    }
    if (!window.__mbJohnnyHorseFightObserver) {
        window.__mbJohnnyHorseFightObserver = setInterval(function () {
            var combatState = inCombat();
            if (combatState.active) {
                state.johnnyHorseFightActive = true;
            } else if (state.johnnyHorseFightActive) {
                state.johnnyHorseFightActive = false;
                state.johnnyHorseDead = false;
                state.johnnyHorseSummonReadyAt = 0;
                state.johnnyHorseMountedHp = JOHNNY_HORSE_MAX_HP;
                if (typeof window.updateSuperButton === "function") window.updateSuperButton();
            }
        }, 200);
    }

    function isStandUser(card) {
        if (!card) return false;
        // DIO Over Heaven uses the original custom SUPER skills and its own
        // THE WORLD visuals; it must never receive the generic stand-summon button.
        var dioName = String(card.name || "").toLowerCase().replace(/[^a-zа-яё0-9]/gi, "");
        if ((typeof window.isDioOverHeavenCard === "function" && window.isDioOverHeavenCard(card)) ||
            (dioName.indexOf("overheaven") !== -1 && (dioName.indexOf("dio") !== -1 || dioName.indexOf("дио") !== -1)) ||
            card.dioGiftVariant === true) return false;
        var isJoJo = String(card.universe || "").toLowerCase() === "jojo" ||
            String(card.patchId || "").toLowerCase() === "jojo";
        // Johnny ACT4 keeps his horse toggle, but is not part of the generic
        // stand-summon system. His SUPER remains the Tusk nail skill.
        return isJoJo && !isJohnnyHorseCard(card) && !!STAND_PROFILES[String(card.name || "")];
    }

    function getStandInfo(card) {
        if (isJohnnyHorseCard(card)) return null;
        var profile = card && STAND_PROFILES[String(card.name || "")];
        if (!profile) return null;
        return profile;
    }

    function formatStandBuff(info) {
        if (!info) return "Нет данных о стенде";
        var speed = Math.round((info.speed - 1) * 100);
        var blocked = Math.round((1 - info.damageFactor) * 100);
        var arenaReduction = Math.round((1 - info.arenaDamageMult) * 100);
        var sign = speed >= 0 ? "+" : "";
        return info.stand + " — " + info.trait +
            " • скорость " + sign + speed + "%" +
            " • стенд блокирует " + blocked + "% урона" +
            " • хитбокс " + info.radius +
            " • в арене получаемый урон -" + arenaReduction + "%";
    }

    function inCombat() {
        var unique = typeof window.isUniqueBossActive === "function" ? window.isUniqueBossActive() : null;
        var arena = typeof arenaActive !== "undefined" && arenaActive;
        return { unique: unique !== null && unique !== false && unique !== "kaido", bossType: unique, arena: !!arena, active: unique !== null || !!arena };
    }

    function currentContext() {
        return typeof window.getBossContext === "function" ? window.getBossContext() : null;
    }

    // Called by each combat mode at the final point where incoming damage is applied.
    // The horse and Johnny each receive exactly half of the effective hit.
    window.MBJohnnyHorseSplitDamage = function (amount) {
        var incoming = Math.max(0, Number(amount) || 0);
        if (!state.johnnyHorseMounted || incoming <= 0) {
            return { applied: false, playerDamage: incoming, horseDamage: 0 };
        }
        var sharedDamage = incoming * 0.5;
        state.johnnyHorseMountedHp = Math.max(0,
            Number(state.johnnyHorseMountedHp) - sharedDamage);
        var horseDied = state.johnnyHorseMountedHp <= 0;
        if (horseDied) {
            state.johnnyHorseMountedHp = 0;
            state.johnnyHorseMounted = false;
            state.johnnyHorseDead = true;
            try {
                if (typeof state.johnnyHorseSetSpeed === "function") state.johnnyHorseSetSpeed(1);
            } catch (e) {}
            stopJohnnyHorseHoofSound();
            if (typeof window.showFloatingText === "function") {
                window.showFloatingText("💔 КОНЬ ПОГИБ, ПРИНИМАЯ ПОЛОВИНУ УРОНА ЗА ДЖОННИ.", "#ff7777");
            }
        }
        if (typeof window.updateSuperButton === "function") window.updateSuperButton();
        return { applied: true, playerDamage: sharedDamage, horseDamage: sharedDamage, horseDied: horseDied };
    };

    function isActiveForCurrentCard() {
        var card = mainCard();
        return !!(state.active && card && !isJohnnyHorseCard(card) && isStandUser(card) && card.name === state.cardName);
    }

    function deactivateStand() {
        if (!state.active) return;
        var restore = state.restoreSpeed;
        var speed = state.originalSpeed;
        state.active = false;
        state.cardName = null;
        state.info = null;
        state.restoreSpeed = null;
        state.originalSpeed = null;
        state.contextType = null;
        state.lastRegenAt = 0;
        if (typeof restore === "function" && Number.isFinite(Number(speed))) {
            try { restore(Number(speed)); } catch (e) {}
        }
    }


    function updateJohnnyHorseButton(card, combat, visible) {
        var horseButton = document.getElementById("mbJohnnyHorseToggle");
        if (!horseButton && document.body) {
            horseButton = document.createElement("button");
            horseButton.id = "mbJohnnyHorseToggle";
            horseButton.type = "button";
            horseButton.style.cssText = "position:fixed;top:max(86px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:3200;display:none;padding:10px 13px;border:1px solid rgba(255,230,160,.8);border-radius:13px;background:linear-gradient(135deg,rgba(113,81,35,.96),rgba(43,35,27,.96));color:#fff3c4;font:900 12px Arial,sans-serif;letter-spacing:.3px;box-shadow:0 3px 12px rgba(0,0,0,.45);touch-action:manipulation;cursor:pointer;";
            horseButton.addEventListener("click", function (ev) {
                if (ev && ev.cancelable) ev.preventDefault();
                if (typeof window.toggleJohnnyHorse === "function") window.toggleJohnnyHorse();
            });
            document.body.appendChild(horseButton);
        }
        if (!horseButton) return;
        var show = !!(visible && combat && combat.active && isJohnnyHorseCard(card));
        horseButton.style.display = show ? "block" : "none";
        if (!show) return;
        var mounted = state.johnnyHorseMounted === true;
        var summon = state.johnnyHorseSummon;
        var cooldownLeft = Math.max(0, Number(state.johnnyHorseSummonReadyAt) - Date.now());
        if (mounted) {
            horseButton.textContent = "🐎 СПЕШИТЬСЯ · ×1";
            horseButton.title = "Спешиться. Конь сохранит оставшееся HP и убежит.";
        } else if (state.johnnyHorseDead) {
            horseButton.textContent = "💀 КОНЬ ПОГИБ · НЕДОСТУПЕН";
            horseButton.title = "До конца текущего боя коня больше нельзя призвать.";
        } else if (summon && summon.phase === "whistle") {
            horseButton.textContent = "📯 ЗОВЁМ КОНЯ...";
            horseButton.title = "Джонни неподвижно стоит 1 секунду, пока свистит.";
        } else if (summon && summon.phase === "approaching") {
            horseButton.textContent = "🐎 КОНЬ В ПУТИ · " + summon.hp + "/" + (Number(summon.maxHp) || JOHNNY_HORSE_MAX_HP) + " HP";
            horseButton.title = "Конь скачет к Джонни и может погибнуть от атак.";
        } else if (summon && summon.phase === "departing") {
            horseButton.textContent = "🐎 КОНЬ УБЕГАЕТ · " + summon.hp + "/" + (Number(summon.maxHp) || JOHNNY_HORSE_MAX_HP) + " HP";
            horseButton.title = "Конь покидает арену. Во время побега он тоже получает урон.";
        } else if (cooldownLeft > 0) {
            horseButton.textContent = "⏳ КОНЬ ОТДЫХАЕТ · " + Math.ceil(cooldownLeft / 1000) + " СЕК.";
            horseButton.title = "Повторный призыв будет доступен через 5 секунд после предыдущего.";
        } else {
            horseButton.textContent = "📯 ПРИЗВАТЬ КОНЯ · ×5";
            horseButton.title = "После свистка Джонни замрёт на 1 секунду, затем конь прибежит с " + JOHNNY_HORSE_MAX_HP + " HP.";
        }
        horseButton.disabled = !!(!mounted && (summon || state.johnnyHorseDead || cooldownLeft > 0));
        horseButton.style.background = mounted
            ? "linear-gradient(135deg,rgba(65,91,124,.97),rgba(28,42,63,.97))"
            : "linear-gradient(135deg,rgba(125,91,39,.97),rgba(53,40,25,.97))";
    }

    function toggleStand() {
        var card = mainCard();
        var combat = inCombat();
        if (!combat.active || !isStandUser(card)) return;
        if (isJohnnyHorseCard(card)) {
            toggleJohnnyHorse();
            return;
        }

        if (combat.arena && typeof arenaPhase !== "undefined" && arenaPhase === "attack") {
            if (typeof window.showFloatingText === "function") window.showFloatingText("⚔️ СНАЧАЛА ЗАКОНЧИ АТАКУ!", "#ffdd00");
            return;
        }

        var bossTestUltimate = !!(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate");
        if (!bossTestUltimate) {
            if (combat.unique) {
                if (typeof window.hasMasteryUniqueSuper === "function" && !window.hasMasteryUniqueSuper(card)) {
                    if (typeof window.showFloatingText === "function") window.showFloatingText("Нужно мастерство 6★ для уникального босса!", "#ff3333");
                    return;
                }
            } else if (typeof window.hasMasterySuper === "function" && !window.hasMasterySuper(card)) {
                if (typeof window.showFloatingText === "function") window.showFloatingText("Нужно мастерство 5★!", "#ff3333");
                return;
            }
        }

        if (isActiveForCurrentCard()) {
            deactivateStand();
            if (typeof window.showFloatingText === "function") window.showFloatingText("СТЕНД УБРАН", "#c8b6ff");
            if (typeof window.updateSuperButton === "function") window.updateSuperButton();
            return;
        }

        deactivateStand();
        var ctxB = currentContext();
        var info = getStandInfo(card);
        state.active = true;
        state.cardName = card.name;
        state.info = info;
        state.contextType = ctxB ? ctxB.type : null;
        state.lastRegenAt = Date.now();

        if (ctxB && typeof ctxB.getHeartSpeed === "function" && typeof ctxB.setHeartSpeed === "function") {
            var speed = Number(ctxB.getHeartSpeed());
            if (Number.isFinite(speed) && speed > 0) {
                state.originalSpeed = speed;
                state.restoreSpeed = ctxB.setHeartSpeed;
                ctxB.setHeartSpeed(speed * info.speed);
            }
        }

        if (typeof window.showFloatingText === "function") {
            window.showFloatingText("🌀 " + info.stand + " призван! Скорость +" + Math.round((info.speed - 1) * 100) + "%", info.color);
        }
        if (typeof window.updateSuperButton === "function") window.updateSuperButton();
    }

    function getHitboxPosition(ctxB) {
        if (!isActiveForCurrentCard()) return null;
        ctxB = ctxB || currentContext();
        if (!ctxB || typeof ctxB.getHeartX !== "function" || typeof ctxB.getHeartY !== "function") return null;
        var x = Number(ctxB.getHeartX()) || 0;
        var y = Number(ctxB.getHeartY()) || 0;
        return {
            x: x > 300 ? x - 23 : x + 23,
            y: y - 9,
            radius: state.info ? state.info.radius : 10,
            color: state.info ? state.info.color : "#d5c1ff"
        };
    }

    function renderStand() {
        if (!isActiveForCurrentCard()) {
            if (state.active) deactivateStand();
            return;
        }
        if (typeof ctx === "undefined" || !ctx) return;
        var p = getHitboxPosition();
        if (!p) return;
        var pulse = 1 + Math.sin(Date.now() / 115) * 0.08;
        var modelScale = Math.max(0.65, Number(p.radius || 10) / 10);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(pulse * modelScale, pulse * modelScale);
        ctx.globalAlpha = 0.92;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        var heartPath = function () {
            ctx.beginPath();
            ctx.moveTo(0, 8);
            ctx.bezierCurveTo(-3, 5, -11, -1, -10, -7);
            ctx.bezierCurveTo(-9, -14, -2, -14, 0, -8);
            ctx.bezierCurveTo(3, -14, 10, -13, 10, -7);
            ctx.bezierCurveTo(11, -1, 3, 5, 0, 8);
            ctx.closePath();
        };
        var gradient = ctx.createLinearGradient(-8, -13, 8, 8);
        gradient.addColorStop(0, "#ffffff");
        gradient.addColorStop(0.42, p.color);
        gradient.addColorStop(1, "#37304a");
        ctx.fillStyle = gradient;
        heartPath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.2;
        heartPath();
        ctx.stroke();
        ctx.fillStyle = "#262238";
        ctx.beginPath();
        ctx.arc(-3.2, -5.5, 1.2, 0, Math.PI * 2);
        ctx.arc(3.2, -5.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    window.isStandUserCard = isStandUser;
    window.isStandUserStandActive = isActiveForCurrentCard;
    window.getStandUserHitboxPosition = getHitboxPosition;
    window.getStandUserDamageFactor = function () {
        return isActiveForCurrentCard() && state.info ? state.info.damageFactor : 0.4;
    };
    window.scaleStandBlockedDamage = function (baseDamage) {
        var base = Math.max(0, Number(baseDamage) || 0);
        var factor = typeof window.getStandUserDamageFactor === "function" ? Number(window.getStandUserDamageFactor()) : 0.4;
        factor = Math.max(0.15, Math.min(0.4, Number.isFinite(factor) ? factor : 0.4));
        return Math.max(1, Math.floor(base * factor));
    };
    window.toggleStandUser = toggleStand;
    window.toggleJohnnyHorse = toggleJohnnyHorse;
    window.renderStandUser = renderStand;
    window.resetStandUser = function () {
        deactivateJohnnyHorse();
        deactivateStand();
    };
    window.MBIsStandUserCard = isStandUser;
    window.MBGetStandUserInfo = getStandInfo;

    // Для стенд-юзеров кнопка SUPER превращается в обычный переключатель призыва.
    var originalToggleSuper = window.toggleSuper;
    if (typeof originalToggleSuper === "function") {
        window.toggleSuper = function () {
            // The test harness owns the selected character. In passive mode, never turn its SUPER button into a stand summon.
            if (window.__mbBossTestMode && window.__mbBossTestAbilityMode === "passive") {
                return originalToggleSuper.apply(this, arguments);
            }
            var card = mainCard();
            if (isJohnnyHorseCard(card)) {
                return originalToggleSuper.apply(this, arguments);
            }
            if (isStandUser(card)) {
                toggleStand();
                return;
            }
            return originalToggleSuper.apply(this, arguments);
        };
    }

    var originalUpdateSuperButton = window.updateSuperButton;
    if (typeof originalUpdateSuperButton === "function") {
        window.updateSuperButton = function () {
            if (window.__mbBossTestMode && window.__mbBossTestAbilityMode === "passive") {
                return originalUpdateSuperButton.apply(this, arguments);
            }
            if (state.active && !isActiveForCurrentCard()) deactivateStand();
            var result = originalUpdateSuperButton.apply(this, arguments);
            var card = mainCard();
            var combat = inCombat();
            if (state.johnnyHorseCardName &&
                (!combat.active || !isJohnnyHorseCard(card) || card.name !== state.johnnyHorseCardName)) {
                deactivateJohnnyHorse();
            }
            if (combat.active && isJohnnyHorseCard(card)) syncJohnnyHorse(card);
            var btn = document.getElementById("superBtn");
            var buffStatus = document.getElementById("standBuffStatus");
            // Johnny's horse toggle remains here; his SUPER skills are handled in supers.js.
            if (isJohnnyHorseCard(card)) {
                updateJohnnyHorseButton(card, combat, !!combat.active);
                if (buffStatus) buffStatus.style.display = "none";
                return result;
            }
            if (!btn || !isStandUser(card) || !combat.active) {
                updateJohnnyHorseButton(card, combat, false);
                if (buffStatus) buffStatus.style.display = "none";
                return result;
            }

            var standInfo = getStandInfo(card);
            var testUltimate = !!(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate");
            var hasMastery = testUltimate || (combat.unique
                ? (typeof window.hasMasteryUniqueSuper !== "function" || window.hasMasteryUniqueSuper(card))
                : (typeof window.hasMasterySuper !== "function" || window.hasMasterySuper(card)));
            updateJohnnyHorseButton(card, combat, hasMastery);
            if (!hasMastery) {
                btn.style.display = "none";
                if (buffStatus) buffStatus.style.display = "none";
                return result;
            }

            btn.style.display = "block";
            btn.disabled = false;
            btn.textContent = isActiveForCurrentCard() ? "⏹ УБРАТЬ СТЕНД" : "🌀 ПРИЗВАТЬ СТЕНД";
            btn.title = formatStandBuff(standInfo);
            if (buffStatus) {
                buffStatus.style.display = "block";
                buffStatus.textContent = (isActiveForCurrentCard() ? "АКТИВЕН: " : "БАФФ СТЕНДА: ") + formatStandBuff(standInfo);
                buffStatus.style.borderColor = standInfo.color;
            }
            btn.style.background = isActiveForCurrentCard() && state.info
                ? "linear-gradient(135deg," + state.info.color + ",#574080)"
                : "linear-gradient(135deg,#6d42a8,#32204e)";
            btn.style.animation = isActiveForCurrentCard() ? "none" : "superPulse 2s infinite";
            var btn2 = document.getElementById("superBtn2");
            var btnDeact = document.getElementById("superBtnDeactivate");
            if (btn2) btn2.style.display = "none";
            if (btnDeact) btnDeact.style.display = "none";
            return result;
        };
    }

    var originalResetAllSupers = window.resetAllSupers;
    if (typeof originalResetAllSupers === "function") {
        window.resetAllSupers = function () {
            deactivateJohnnyHorse();
            deactivateStand();
            return originalResetAllSupers.apply(this, arguments);
        };
    }

    if (!window.__mbJohnnyHorseRenderClockStarted && typeof window.requestAnimationFrame === "function") {
        window.__mbJohnnyHorseRenderClockStarted = true;
        window.__mbJohnnyHorseRenderFrame = 0;
        var mbJohnnyHorseRenderClockTick = function () {
            window.__mbJohnnyHorseRenderFrame = (Number(window.__mbJohnnyHorseRenderFrame) || 0) + 1;
            window.requestAnimationFrame(mbJohnnyHorseRenderClockTick);
        };
        window.requestAnimationFrame(mbJohnnyHorseRenderClockTick);
    }

    window.MBDrawJohnnyHorseLowLayer = function (renderContext) {
        if (!renderContext) return false;
        var frameId = typeof window.__mbJohnnyHorseRenderFrame === "number"
            ? window.__mbJohnnyHorseRenderFrame
            : Math.floor(Date.now() / 16);
        if (state.johnnyHorseLastDrawFrame === frameId &&
            state.johnnyHorseLastDrawContext === renderContext) return false;
        state.johnnyHorseLastDrawFrame = frameId;
        state.johnnyHorseLastDrawContext = renderContext;
        try {
            if (typeof window.MBDrawJohnnyHorseArrival === "function") window.MBDrawJohnnyHorseArrival(renderContext);
            if (typeof window.MBDrawJohnnyHorseMounted === "function") window.MBDrawJohnnyHorseMounted(renderContext);
        } catch (e) {}
        return true;
    };

    var originalRenderSuperVisuals = window.renderSuperVisuals;
    if (typeof originalRenderSuperVisuals === "function" && !window.__mbJohnnyHorseRenderHookInstalled) {
        window.__mbJohnnyHorseRenderHookInstalled = true;
        var mbJohnnyHorseRenderWrapped = function () {
            try {
                var horseRenderContext = arguments[0] || (typeof ctx !== "undefined" ? ctx : null);
                if (typeof window.MBDrawJohnnyHorseLowLayer === "function") {
                    window.MBDrawJohnnyHorseLowLayer(horseRenderContext);
                }
            } catch (e) {}
            var result = originalRenderSuperVisuals.apply(this, arguments);
            renderStand();
            return result;
        };
        mbJohnnyHorseRenderWrapped._mbJohnnyHorseWrapped = true;
        window.renderSuperVisuals = mbJohnnyHorseRenderWrapped;
    }

    // Арена обычная принимает урон через applyHit; стенд даёт небольшой универсальный бонус защиты.
    var originalApplyHit = window.applyHit;
    if (typeof originalApplyHit === "function") {
        window.applyHit = function (damage, textMsg, isTrueOneshot) {
            if (isActiveForCurrentCard() && state.info && Number(damage) > 0) {
                damage = Math.max(1, Math.floor(Number(damage) * state.info.arenaDamageMult));
            }
            return originalApplyHit.call(this, damage, textMsg, isTrueOneshot);
        };
    }
})();
