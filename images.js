// ========== ИЗОБРАЖЕНИЯ КАРТ (пути к файлам) ==========
const cardImages = {
    // ========== ОБЫЧНАЯ ==========
    "Луффи": "images/i (14).jpeg",
    "Усопп": null,
    "Нами": null,
    "Ездок": null,
    "Деку (безпричудный)": null,
    "Консперон (обычный)": null,
    "Танджиро": null,
    "Уборщик Коби": null,
    "Аста": null,
    "Хьюи (слабый)": null,
    "Френчи": null,
    "Дональд": null,
    "ДИО Over Heaven": "images/Super_Dio_2.gif",
    "ДИО (кастрированный)": "images/Super_Dio_2.gif",
    "Дио": "images/Super_Dio_2.gif",
    "Белоус": "images/Belous_1.png",

    // ========== РЕДКАЯ ==========
    "Брук": null,
    "Иноске": null,
    "Киллуа": null,
    "Рейген": null,
    "Марк (слабый)": null,
    "ММ (Марвин)": null,
    "Кимико (начало)": null,
    "Ева Уилкинс": null,

    // ========== СВЕРХ РЕДКАЯ ==========
    "Луффи (2 гир)": null,
    "Зоро (до таймскипа)": null,
    "Санджи (до таймскипа)": null,
    "Гаара": null,
    "Эмир": null,
    "Эрен (Кадет)": null,
    "Коби (Солдат)": null,
    "Ренджи": null,
    "Киришима": null,
    "Райан (Ребенок)": null,
    "Рекс Слоан": null,
    "Дупли-Кейт": null,
    "Пучино": null,
    "Мреющий": null,

    // ========== ЭПИК ==========
    "Луффи (Таймскип)": null,
    "Ло": null,
    "Итачи": null,
    "Эрен": null,
    "Гатс": null,
    "Кид": null,
    "Какаши": null,
    "Галактический Коби": null,
    "Хоумлендер (ослаб.)": null,
    "Робот (Руди)": null,
    "Чёрный Нуар": null,
    "Кимико": null,
    "Ракета": null,

    // ========== МИФИЧЕСКАЯ ==========
    "Луффи (4 гир)": null,
    "Наруто (Мудрец)": null,
    "Гоку (SSJ)": null,
    "Годжо": null,
    "Сукуна (15)": null,
    "Эйс": null,
    "Дядя Гарп": null,
    "Марк (Вилтрумит)": null,
    "Ло (Пробуждение)": null,
    "Кинг (Пламя)": null,
    "Зверь (Бист)": null,
    "Королева Мэйв": null,
    "Солдатик(флешбек)": null,
    "Штормфронт": null,
    "Омни-Мэн (сдерж.)": null,
    "Звёздочка": null,

    // ========== ЛЕГЕНДАРНАЯ ==========
    "Кудзан": null,
    "Шанкс": null,
    "Хоумлендер": null,
    "Наруто (Барион)": null,
    "Гоку (UI)": null,
    "Вегета (UE)": null,
    "Мадара": null,
    "Галактический Гарп": null,
    "Омни-Мэн": null,
    "Ло (Бессмертный)": null,
    "Штормфронт (Грозовой фронт)": null,
    "Виктория Ньюман (Кровавый контроль)": null,

    // ========== СЕКРЕТНАЯ ==========
"Луффи: Ника, Бог Солнца": "images/1778685728827.png",
"Космический Гароу": "images/IMG_20260714_235210_769.png" ,
"Сайтама": "images/1778685567646.png",
"Борос": "images/1778685506994.png",
"Бог Усопп": "images/IMG_20260513_232322_294.png",
"Зено": "images/1778685490651.png",
"Антиспиральщик": "images/Антиспиральщик.png" ,
"Молодой Гарп": "images/Garp.png",
"Им (Правитель)": null,
"Космический Дэнди": "images/IMG_20260607_162922_098.png" ,
    "Такаба": "images/Takaba.png",
"Кайдо": "images/Kaydo.png",
    "Кайдо (Прайм)": null,
"Император Марк": "images/IMG_20260607_150237_981.png" ,
"Деку (100%)": "images/IMG_20260714_235027_021.png" ,
"Всемогущий (прайм)": "images/IMG_20260607_143127_966.png" ,

    // ========== ЭВОЛЮЦИОННАЯ ==========
    "Луффи : Король пиратов": null,
    "Сайтама/Гароу": null,
    "Гарп/Кудзан": null,
    "Семёрка": null,
    "Уильям Фрэнсис": null,

    // ========== БОСС ==========
    "Охотник за головами": null,
    "Король Демонов": null,
    "Маджин Буу": null,
    "Король Пиратов": null,

    // ========== ПАСХАЛКА ==========
    "Пельмешка": null,
    "Попугай Соня": null,
    "Кофе": null
};

function getCardImage(cardName) {
    return cardImages[cardName] || null;
}


// ========== СПРАЙТЫ БОССОВ И УНИКАЛЬНЫХ ПЕРСОНАЖЕЙ ==========
const characterImages = {
    dio: "images/Super_Dio_2.gif",
    whitebeard: "images/Belous_1.png"
};

function getCharacterImage(characterKey) {
    return characterImages[characterKey] || null;
}

// Явный экспорт нужен загрузчику и игровым модулям.
window.characterImages = characterImages;
window.getCharacterImage = getCharacterImage;

// Аватары для онлайн-профилей: изображения карт и отдельные наградные аватары.
var mbCardAvatarOptions = Object.keys(cardImages)
    .filter(function (name) {
        return typeof cardImages[name] === "string" && cardImages[name].indexOf("images/") === 0;
    })
    .map(function (name) {
        return { name: name, path: cardImages[name] };
    });

var mbPermanentBossAvatarOptions = [
    {
        name: "avatar:anti_spiral_1500",
        label: "Антиспиральщик · победа на 1500-й волне",
        path: "Model/20261218_231100.gif",
        unlockKey: "anti_spiral_1500",
        lockHint: "Победи Антиспиральщика на 1500-й волне. Аватар откроется навсегда и не сбросится после ребирта."
    },
    {
        name: "avatar:anti_spiral_1500_photo",
        label: "Антиспиральщик · победа на 1500-й волне",
        path: "images/IMG_20260607_143139_149.png",
        unlockKey: "anti_spiral_1500",
        lockHint: "Победи Антиспиральщика на 1500-й волне. Аватар откроется навсегда и не сбросится после ребирта."
    },
    {
        name: "avatar:kaido_dragon_750",
        label: "Кайдо · достижение 750-й волны",
        path: "kaido/Дракон .PNG",
        unlockKey: "wave_750",
        lockHint: "Достигни 750-й волны хотя бы один раз. Аватар откроется навсегда и не сбросится после ребирта."
    },
    {
        name: "avatar:gurren_obtained",
        label: "Гуррен · получение карты",
        path: "images/Без названия17_20261219221347.png",
        unlockKey: "gurren_obtained",
        lockHint: "Получи карту Гуррен хотя бы один раз. Аватар откроется навсегда и не сбросится после ребирта."
    },
    {
        name: "avatar:living_stone_super_2000",
        label: "Супер Живой Камень · победа на 2000-й волне",
        path: "images/Без названия26_20261230163959.png",
        unlockKey: "living_stone_super_2000",
        lockHint: "Победи Супер Живой Камень на 2000-й волне. Аватар откроется навсегда и не сбросится после ребирта."
    }
];

window.MBAvatarOptions = mbCardAvatarOptions.concat(mbPermanentBossAvatarOptions);
