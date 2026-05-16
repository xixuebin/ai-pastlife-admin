"""预制前世角色池，供生成结果和默认素材复用。"""

from random import sample
from typing import Any

from app.extended_characters import EXTENDED_ROLE_CATALOG


ROLE_CATALOG: list[dict[str, Any]] = [
    {"id": "roman_knight", "image": "/assets/role-portraits/roman-knight.png", "zh": {"name": "罗马骑士", "era": "古罗马帝国", "tags": ["荣誉", "纪律", "军团"], "story": "你曾站在赤红军旗下，守护帝国边境的道路。你的力量来自纪律，而真正的遗产，是保护身后之人的承诺。"}, "en": {"name": "Roman Knight", "era": "Ancient Rome", "tags": ["Honor", "Discipline", "Legion"], "story": "You once stood beneath crimson standards, guarding the border roads of an empire."}},
    {"id": "qin_general", "image": "/assets/role-portraits/qin-general.png", "zh": {"name": "秦国将军", "era": "战国秦地", "tags": ["统帅", "铁志", "一统"], "story": "你曾率军穿过尘土与战鼓，相信秩序能终结无尽争战。"}, "en": {"name": "Qin General", "era": "Qin Dynasty", "tags": ["Command", "Iron Will", "Unification"], "story": "You led soldiers through dust and bronze drums, believing order could end endless war."}},
    {"id": "song_scholar", "image": "/assets/role-portraits/song-scholar.png", "zh": {"name": "宋代书生", "era": "宋代书院", "tags": ["清雅", "诗书", "风骨"], "story": "你曾在灯下读到天明，文章里藏着温柔与勇气。"}, "en": {"name": "Song Scholar", "era": "Song Dynasty", "tags": ["Wisdom", "Poetry", "Integrity"], "story": "You studied beneath lamplight until dawn, writing essays with tenderness and courage."}},
    {"id": "japanese_geisha", "image": "/assets/role-portraits/japanese-geisha.png", "zh": {"name": "日本艺伎", "era": "古都京都", "tags": ["优雅", "艺道", "洞察"], "story": "你曾在灯影摇曳的房间里修习乐音、仪态与沉默。"}, "en": {"name": "Japanese Geisha", "era": "Old Kyoto", "tags": ["Grace", "Art", "Memory"], "story": "You mastered music, gesture, and silence in lantern-lit rooms."}},
    {"id": "tang_beauty", "image": "/assets/role-portraits/tang-beauty.png", "zh": {"name": "唐朝佳丽", "era": "盛唐宫廷", "tags": ["华彩", "浪漫", "宫阙"], "story": "你曾行过宫阙长廊，丝绸与诗歌共同书写命运。"}, "en": {"name": "Tang Beauty", "era": "Tang Dynasty", "tags": ["Radiance", "Romance", "Palace"], "story": "You walked through palace corridors where silk and poetry shaped destiny."}},
    {"id": "republic_student", "image": "/assets/role-portraits/republic-student.png", "zh": {"name": "民国学生", "era": "民国校园", "tags": ["觉醒", "青春", "理想"], "story": "你曾抱着书本走过雨后的街道，相信知识能打开新的世纪。"}, "en": {"name": "Republican-Era Student", "era": "Republican China", "tags": ["Awakening", "Youth", "Ideal"], "story": "You carried books through rain-washed streets, believing knowledge could open a new century."}},
    {"id": "egyptian_priestess", "image": "/assets/role-portraits/egyptian-priestess.png", "zh": {"name": "埃及女祭司", "era": "古埃及神庙", "tags": ["神谕", "星象", "守秘"], "story": "你曾在尼罗河畔记录星辰，以沉默守护神庙深处的预言。"}, "en": {"name": "Egyptian Priestess", "era": "Ancient Egypt", "tags": ["Oracle", "Stars", "Mystery"], "story": "You read the stars beside the Nile and guarded temple prophecies."}},
    {"id": "viking_seer", "image": "/assets/role-portraits/viking-seer.png", "zh": {"name": "维京先知", "era": "北欧峡湾", "tags": ["风暴", "预言", "航海"], "story": "你曾听懂海风与乌鸦的讯息，为远航者指认命运的方向。"}, "en": {"name": "Viking Seer", "era": "Norse Fjords", "tags": ["Storm", "Prophecy", "Voyage"], "story": "You listened to sea winds and ravens, guiding voyagers toward fate."}},
    {"id": "persian_astronomer", "image": "/assets/role-portraits/persian-astronomer.png", "zh": {"name": "波斯星官", "era": "古波斯天文台", "tags": ["星盘", "学识", "远行"], "story": "你曾在沙漠夜空下校准星盘，把人的漂泊写进天象。"}, "en": {"name": "Persian Astronomer", "era": "Ancient Persia", "tags": ["Astrolabe", "Learning", "Journey"], "story": "You mapped wandering lives beneath the desert stars."}},
    {"id": "mayan_guardian", "image": "/assets/role-portraits/mayan-guardian.png", "zh": {"name": "玛雅守卫", "era": "玛雅城邦", "tags": ["丛林", "石刻", "守护"], "story": "你曾守在雨林石阶前，记住每一次日影落在神庙的位置。"}, "en": {"name": "Mayan Guardian", "era": "Mayan City-State", "tags": ["Jungle", "Stone", "Guardian"], "story": "You guarded temple steps where sunlight marked sacred time."}},
    {"id": "celtic_druid", "image": "/assets/role-portraits/celtic-druid.png", "zh": {"name": "凯尔特德鲁伊", "era": "古凯尔特森林", "tags": ["森林", "疗愈", "仪式"], "story": "你曾在橡树林中采集露水，用古老仪式安抚破碎的人心。"}, "en": {"name": "Celtic Druid", "era": "Celtic Forest", "tags": ["Forest", "Healing", "Ritual"], "story": "You gathered dew in oak groves and healed wounded hearts."}},
    {"id": "mongol_archer", "image": "/assets/role-portraits/mongol-archer.png", "zh": {"name": "蒙古射手", "era": "草原帝国", "tags": ["草原", "弓马", "自由"], "story": "你曾在长风里策马张弓，知道自由也需要纪律守护。"}, "en": {"name": "Mongol Archer", "era": "Steppe Empire", "tags": ["Steppe", "Bow", "Freedom"], "story": "You rode with the long wind, knowing freedom needs discipline."}},
    {"id": "renaissance_painter", "image": "/assets/role-portraits/renaissance-painter.png", "zh": {"name": "文艺复兴画师", "era": "佛罗伦萨工坊", "tags": ["光影", "艺术", "人文"], "story": "你曾在颜料与透视线之间寻找人的尊严和灵魂。"}, "en": {"name": "Renaissance Painter", "era": "Florentine Workshop", "tags": ["Light", "Art", "Humanism"], "story": "You searched for human dignity between pigment and perspective."}},
    {"id": "french_musketeer", "image": "/assets/role-portraits/french-musketeer.png", "zh": {"name": "法兰西火枪手", "era": "法兰西宫廷", "tags": ["决斗", "忠诚", "荣光"], "story": "你曾在宫廷阴影里拔剑，为一句承诺承担危险。"}, "en": {"name": "French Musketeer", "era": "French Court", "tags": ["Duel", "Loyalty", "Glory"], "story": "You drew your blade in courtly shadows for a single promise."}},
    {"id": "indian_dancer", "image": "/assets/role-portraits/indian-dancer.png", "zh": {"name": "印度神庙舞者", "era": "古印度神庙", "tags": ["舞步", "信仰", "花环"], "story": "你曾用脚铃与手势讲述神明和人间的爱恨。"}, "en": {"name": "Indian Temple Dancer", "era": "Ancient India", "tags": ["Dance", "Faith", "Garland"], "story": "You told divine and human stories through bells and gesture."}},
    {"id": "arabian_merchant", "image": "/assets/role-portraits/arabian-merchant.png", "zh": {"name": "阿拉伯商旅", "era": "丝路绿洲", "tags": ["商路", "沙漠", "交易"], "story": "你曾带着香料穿越沙海，懂得信任比黄金更贵。"}, "en": {"name": "Arabian Merchant", "era": "Silk Road Oasis", "tags": ["Trade", "Desert", "Trust"], "story": "You crossed deserts with spices, knowing trust outweighed gold."}},
    {"id": "tibetan_monk", "image": "/assets/role-portraits/tibetan-monk.png", "zh": {"name": "雪域僧人", "era": "雪域寺院", "tags": ["修行", "雪山", "慈悲"], "story": "你曾在雪山晨钟里修行，把执念慢慢交还给风。"}, "en": {"name": "Tibetan Monk", "era": "Himalayan Monastery", "tags": ["Practice", "Mountain", "Compassion"], "story": "You practiced beside mountain bells, releasing attachment into the wind."}},
    {"id": "korean_court_lady", "image": "/assets/role-portraits/korean-court-lady.png", "zh": {"name": "朝鲜宫廷女官", "era": "朝鲜王朝宫廷", "tags": ["礼制", "宫廷", "沉静"], "story": "你曾在严密礼制中守住分寸，也守住无人知晓的温柔。"}, "en": {"name": "Joseon Court Lady", "era": "Joseon Court", "tags": ["Ritual", "Court", "Calm"], "story": "You kept grace and hidden tenderness within strict court ritual."}},
    {"id": "inca_sun_keeper", "image": "/assets/role-portraits/inca-sun-keeper.png", "zh": {"name": "印加太阳守护者", "era": "安第斯高地", "tags": ["太阳", "山脊", "祭仪"], "story": "你曾在高山金光中守护祭仪，听见石头里的回声。"}, "en": {"name": "Inca Sun Keeper", "era": "Andean Highlands", "tags": ["Sun", "Ridge", "Rite"], "story": "You guarded rites in mountain gold and heard echoes inside stone."}},
    {"id": "edwardian_nurse", "image": "/assets/role-portraits/edwardian-nurse.png", "zh": {"name": "爱德华时代护士", "era": "近代欧洲医院", "tags": ["救护", "坚韧", "温柔"], "story": "你曾在煤气灯下照看伤者，用温柔抵抗时代的冷硬。"}, "en": {"name": "Edwardian Nurse", "era": "Edwardian Europe", "tags": ["Care", "Resilience", "Tenderness"], "story": "You cared for the wounded under gaslight with resilient tenderness."}},
    {"id": "byzantine_iconographer", "image": "/assets/role-portraits/renaissance-painter.png", "zh": {"name": "拜占庭圣像画师", "era": "拜占庭修道院", "tags": ["金箔", "信仰", "圣像"], "story": "你曾在烛光与金箔之间描绘圣像，把沉默的祈祷封进颜料。"}, "en": {"name": "Byzantine Iconographer", "era": "Byzantine Monastery", "tags": ["Gold Leaf", "Faith", "Icon"], "story": "You painted sacred icons by candlelight, sealing silent prayers into pigment."}},
    {"id": "aztec_eagle_warrior", "image": "/assets/role-portraits/mayan-guardian.png", "zh": {"name": "阿兹特克鹰战士", "era": "阿兹特克帝国", "tags": ["鹰羽", "勇武", "祭仪"], "story": "你曾披着鹰羽守卫石阶，在鼓声中把勇气献给太阳。"}, "en": {"name": "Aztec Eagle Warrior", "era": "Aztec Empire", "tags": ["Eagle Feathers", "Valor", "Rite"], "story": "You guarded stone steps in eagle feathers, offering courage to the sun through drums."}},
    {"id": "ottoman_cartographer", "image": "/assets/role-portraits/persian-astronomer.png", "zh": {"name": "奥斯曼制图师", "era": "奥斯曼宫廷", "tags": ["海图", "宫廷", "远航"], "story": "你曾在宫廷灯下绘制海图，让未知海岸先在纸上抵达。"}, "en": {"name": "Ottoman Cartographer", "era": "Ottoman Court", "tags": ["Sea Chart", "Court", "Voyage"], "story": "You drew sea charts under palace lamps, letting unknown coasts arrive first on paper."}},
    {"id": "maori_navigator", "image": "/assets/role-portraits/viking-seer.png", "zh": {"name": "毛利航海者", "era": "波利尼西亚远航", "tags": ["星路", "海潮", "族群"], "story": "你曾读懂星路与潮汐，带领族人穿过无边的蓝色夜晚。"}, "en": {"name": "Maori Navigator", "era": "Polynesian Voyaging", "tags": ["Star Path", "Tide", "Kinship"], "story": "You read stars and tides, guiding your people through endless blue nights."}},
    {"id": "rus_healer", "image": "/assets/role-portraits/celtic-druid.png", "zh": {"name": "罗斯草药医", "era": "基辅罗斯村落", "tags": ["草药", "雪林", "守护"], "story": "你曾在雪林里采集草药，用温热药汤守住村庄的冬天。"}, "en": {"name": "Rus Herbal Healer", "era": "Kievan Rus Village", "tags": ["Herbs", "Snow Forest", "Protection"], "story": "You gathered herbs in snowy woods, guarding winter villages with warm remedies."}},
    {"id": "nubian_archer", "image": "/assets/role-portraits/egyptian-priestess.png", "zh": {"name": "努比亚弓手", "era": "古努比亚王国", "tags": ["弓箭", "尼罗河", "守境"], "story": "你曾在尼罗河上游拉满长弓，守护黑土地与金色边境。"}, "en": {"name": "Nubian Archer", "era": "Ancient Nubia", "tags": ["Bow", "Nile", "Border"], "story": "You drew the longbow upstream on the Nile, guarding black soil and golden borders."}},
    {"id": "greek_oracle", "image": "/assets/role-portraits/egyptian-priestess.png", "zh": {"name": "希腊女神谕者", "era": "古希腊神庙", "tags": ["月桂", "预言", "神庙"], "story": "你曾在月桂香气中倾听神谕，把命运说给远行的人。"}, "en": {"name": "Greek Oracle", "era": "Ancient Greek Temple", "tags": ["Laurel", "Prophecy", "Temple"], "story": "You listened for prophecy among laurel smoke, speaking fate to travelers."}},
    {"id": "polynesian_chief", "image": "/assets/role-portraits/inca-sun-keeper.png", "zh": {"name": "波利尼西亚酋长", "era": "太平洋岛屿部族", "tags": ["纹身", "海岛", "统领"], "story": "你曾以纹身记录血脉，在海风里守护岛屿与族人的约定。"}, "en": {"name": "Polynesian Chief", "era": "Pacific Island Tribe", "tags": ["Tattoo", "Island", "Leadership"], "story": "Your tattoos recorded lineage as you guarded island vows in ocean wind."}},
    {"id": "medieval_alchemist", "image": "/assets/role-portraits/persian-astronomer.png", "zh": {"name": "中世纪炼金术士", "era": "中世纪欧洲工坊", "tags": ["炼金", "秘仪", "求知"], "story": "你曾在玻璃瓶与炉火前寻找转化之道，相信灵魂也能被提纯。"}, "en": {"name": "Medieval Alchemist", "era": "Medieval European Workshop", "tags": ["Alchemy", "Ritual", "Inquiry"], "story": "You searched for transformation among glass vessels and fire, believing souls could be refined."}},
    {"id": "dutch_cartographer", "image": "/assets/role-portraits/french-musketeer.png", "zh": {"name": "荷兰航海制图师", "era": "荷兰黄金时代", "tags": ["航海", "地图", "贸易"], "story": "你曾用墨线测量风暴后的海面，把远方折进一张地图。"}, "en": {"name": "Dutch Maritime Cartographer", "era": "Dutch Golden Age", "tags": ["Navigation", "Map", "Trade"], "story": "You measured storm-tossed seas in ink, folding distant horizons into maps."}},
]

ROLE_CATALOG.extend(EXTENDED_ROLE_CATALOG)


def normalize_role_image_url(image_url: str | None) -> str:
    """将旧的 SVG 角色图地址迁移为 AI 生成的 PNG 地址。"""
    if not image_url:
        return ""
    if image_url.startswith("/assets/role-portraits/") and image_url.endswith(".svg"):
        return f"{image_url[:-4]}.png"
    return image_url


def pick_role_portraits(locale: str = "zh-CN", count: int = 5) -> list[dict[str, Any]]:
    """从内置角色池中随机抽取指定数量的肖像。"""
    lang_key = "en" if locale.startswith("en") else "zh"
    selected_roles = sample(ROLE_CATALOG, min(count, len(ROLE_CATALOG)))
    return [
        {
            "id": role["id"],
            "name": role[lang_key]["name"],
            "era": role[lang_key]["era"],
            "tags": role[lang_key]["tags"],
            "story": role[lang_key]["story"],
            "preview_url": normalize_role_image_url(role["image"]),
            "hd_url": normalize_role_image_url(role["image"]),
            "locked": False,
        }
        for role in selected_roles
    ]
