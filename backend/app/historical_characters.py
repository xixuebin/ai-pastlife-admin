"""
历史人物角色详细配置

为每个历史人物提供：
- 基本信息：名称、时代、性别
- 性格特征：核心性格关键词
- 形象特征：外貌、服装、气质描述
- 提示词模板：用于生成该人物的独特肖像
"""

from typing import Any, Dict, List

from app.extended_characters import EXTENDED_HISTORICAL_CHARACTERS

# 扩展的历史人物配置，包含详细的性格和形象特征
HISTORICAL_CHARACTERS: Dict[str, Dict[str, Any]] = {
    "roman_knight": {
        "gender": "male",
        "name_zh": "罗马骑士",
        "name_en": "Roman Knight",
        "era_zh": "古罗马帝国 (公元前753年-公元476年)",
        "era_en": "Ancient Rome (753 BC - 476 AD)",
        "personality": ["荣誉", "纪律", "勇气", "忠诚", "坚毅"],
        "appearance": {
            "age": "30-40岁",
            "build": "健壮魁梧，军事训练塑造的体魄",
            "hair": "短发或剃光，符合军团规范",
            "skin": "常年征战，皮肤粗糙",
            "expression": "眼神坚定，面容刚毅"
        },
        "clothing": {
            "armor": "青铜或铁制胸甲，刻有军团徽章",
            "helmet": "罗马军团头盔，带有羽饰",
            "weapons": "短剑(gladius)和长矛(pilum)",
            "accessories": "军用腰带、护腿、军团斗篷"
        },
        "scene": "军营、战场、罗马城墙、竞技场",
        "prompt_template_zh": "一位罗马骑士，身穿青铜胸甲，军团头盔带有红色羽饰，手持短剑gladius。面容刚毅，眼神坚定，展现出军事纪律和荣誉感。背景是罗马城墙或军营。",
        "prompt_template_en": "A Roman knight wearing bronze chest armor, legion helmet with red plume, holding gladius sword. Face is determined and resolute, showing military discipline and honor. Background shows Roman walls or military camp."
    },
    
    "qin_general": {
        "gender": "male",
        "name_zh": "秦国将军",
        "name_en": "Qin General",
        "era_zh": "战国时期秦国 (公元前770年-公元前221年)",
        "era_en": "Qin State, Warring States Period (770 BC - 221 BC)",
        "personality": ["统帅", "铁志", "野心", "果断", "威严"],
        "appearance": {
            "age": "35-50岁",
            "build": "高大威猛，长期征战",
            "hair": "束发，用冠带固定",
            "skin": "饱经风霜",
            "expression": "眼神锐利，面容威严"
        },
        "clothing": {
            "armor": "青铜铠甲，秦国风格",
            "helmet": "将军盔，带有铜饰",
            "weapons": "青铜长剑、战戈",
            "accessories": "战袍、军用玉佩"
        },
        "scene": "战场、军帐、秦国城墙、统一战争场景",
        "prompt_template_zh": "一位秦国将军，身穿青铜铠甲，佩戴将军盔，手持青铜长剑。面容威严，眼神锐利，展现统帅风范。背景是战国战场或秦国军帐。",
        "prompt_template_en": "A Qin dynasty general wearing bronze armor, general helmet, holding bronze sword. Face is imposing, eyes sharp, showing commanding presence. Background shows Warring States battlefield or Qin military tent."
    },
    
    "song_scholar": {
        "gender": "male",
        "name_zh": "宋代书生",
        "name_en": "Song Scholar",
        "era_zh": "宋代 (公元960年-1279年)",
        "era_en": "Song Dynasty (960 AD - 1279 AD)",
        "personality": ["清雅", "智慧", "内敛", "儒雅", "风骨"],
        "appearance": {
            "age": "25-35岁",
            "build": "修长清瘦，文人气质",
            "hair": "长发束冠，儒雅发型",
            "skin": "清白文雅",
            "expression": "眼神温和，面容儒雅"
        },
        "clothing": {
            "robe": "宋代文人长袍，素雅颜色",
            "hat": "文人帽，东坡巾风格",
            "accessories": "笔墨纸砚、书卷、玉佩",
            "shoes": "布鞋或云履"
        },
        "scene": "书院、竹林、书房、园林",
        "prompt_template_zh": "一位宋代书生，身穿素雅长袍，佩戴文人帽，手持书卷。面容儒雅，眼神温和，展现文人风骨。背景是书院竹林或书房。",
        "prompt_template_en": "A Song dynasty scholar wearing elegant robe, scholar hat, holding scroll. Face is refined, eyes gentle, showing intellectual integrity. Background shows academy bamboo grove or study room."
    },
    
    "japanese_geisha": {
        "gender": "female",
        "name_zh": "日本艺伎",
        "name_en": "Japanese Geisha",
        "era_zh": "古都京都 (江户时代，公元1603年-1868年)",
        "era_en": "Old Kyoto, Edo Period (1603 AD - 1868 AD)",
        "personality": ["优雅", "技艺", "洞察", "神秘", "柔韧"],
        "appearance": {
            "age": "20-30岁",
            "build": "纤细柔美",
            "hair": "传统日本发型，配发簪",
            "skin": "白皙，传统妆容",
            "expression": "眼神深邃，面容恬静"
        },
        "clothing": {
            "kimono": "华丽和服，传统图案",
            "obi": "精致腰带",
            "accessories": "折扇、发簪、花饰",
            "makeup": "传统艺伎妆容，红唇白面"
        },
        "scene": "京都町屋、茶室、樱花庭院、灯笼房间",
        "prompt_template_zh": "一位日本艺伎，身穿华丽和服，精致腰带，手持折扇，传统妆容。面容恬静优雅，眼神深邃，展现艺道精髓。背景是京都茶室或樱花庭院。",
        "prompt_template_en": "A Japanese geisha wearing ornate kimono, elaborate obi, holding fan, traditional makeup. Face is serene and elegant, eyes profound, showing artistic mastery. Background shows Kyoto tea house or cherry blossom garden."
    },
    
    "tang_beauty": {
        "gender": "female",
        "name_zh": "唐朝佳丽",
        "name_en": "Tang Beauty",
        "era_zh": "盛唐时期 (公元618年-907年)",
        "era_en": "Tang Dynasty Golden Age (618 AD - 907 AD)",
        "personality": ["华彩", "浪漫", "自信", "雍容", "灵动"],
        "appearance": {
            "age": "18-28岁",
            "build": "丰腴优美，唐朝审美",
            "hair": "高髻发型，配金饰",
            "skin": "白皙红润",
            "expression": "眼神灵动，面容雍容华贵"
        },
        "clothing": {
            "dress": "唐代宫廷华服，丝绸材质",
            "pattern": "牡丹、凤凰等华丽图案",
            "accessories": "金饰、玉佩、丝绸披帛",
            "makeup": "唐代妆容，面贴花黄"
        },
        "scene": "宫殿长廊、牡丹花园、丝路驿站、宫廷宴会",
        "prompt_template_zh": "一位唐朝佳丽，身穿华丽宫廷丝绸服饰，佩戴金饰和玉佩，高髻发型。面容雍容华贵，眼神灵动，展现盛唐风华。背景是宫廷长廊或牡丹花园。",
        "prompt_template_en": "A Tang dynasty beauty wearing splendid court silk attire, gold ornaments and jade, high hair bun. Face is noble and radiant, eyes lively, showing Tang dynasty splendor. Background shows palace corridor or peony garden."
    },
    
    "republic_student": {
        "gender": "mixed",  # 可以是男或女
        "name_zh": "民国学生",
        "name_en": "Republican-Era Student",
        "era_zh": "民国时期 (公元1912年-1949年)",
        "era_en": "Republican China (1912 AD - 1949 AD)",
        "personality": ["觉醒", "理想", "热血", "求知", "革新"],
        "appearance": {
            "age": "18-22岁",
            "build": "青年体态",
            "hair": "男生短发，女生齐耳短发或辫子",
            "skin": "青春活力",
            "expression": "眼神坚定，面容充满理想"
        },
        "clothing": {
            "uniform": "民国学生制服，中山装或校服",
            "style": "简洁朴素",
            "accessories": "书本、眼镜、学生帽",
            "color": "灰、蓝、白为主"
        },
        "scene": "民国校园、雨后街道、图书馆、学生运动场景",
        "prompt_template_zh": "一位民国学生，身穿学生制服，手持书本，短发整齐。面容充满理想，眼神坚定，展现觉醒时代的青年风貌。背景是民国校园或雨后街道。",
        "prompt_template_en": "A Republican-era student wearing uniform, holding books, neat short hair. Face full of ideals, eyes determined, showing awakened youth of the era. Background shows Republican campus or rain-washed streets."
    },
    
    "egyptian_priestess": {
        "gender": "female",
        "name_zh": "埃及女祭司",
        "name_en": "Egyptian Priestess",
        "era_zh": "古埃及新王国时期 (公元前1550年-公元前1070年)",
        "era_en": "Ancient Egypt New Kingdom (1550 BC - 1070 BC)",
        "personality": ["神秘", "智慧", "虔诚", "守秘", "神圣"],
        "appearance": {
            "age": "25-35岁",
            "build": "修长优雅",
            "hair": "黑色长发，配金饰头冠",
            "skin": "深色肌肤",
            "expression": "眼神神秘，面容神圣庄严"
        },
        "clothing": {
            "dress": "埃及祭司白袍，金色装饰",
            "headdress": "神圣头冠，配蛇形饰品",
            "accessories": "金饰、护身符、法杖",
            "makeup": "埃及眼妆，浓重眼线"
        },
        "scene": "神庙内殿、尼罗河畔、金字塔前、星空下",
        "prompt_template_zh": "一位埃及女祭司，身穿神圣白袍，佩戴金色头冠和蛇形饰品，手持法杖。面容神圣庄严，眼神神秘，展现神庙守护者的智慧。背景是神庙内殿或尼罗河畔。",
        "prompt_template_en": "An Egyptian priestess wearing sacred white robe, golden headdress with serpent ornament, holding staff. Face is solemn and sacred, eyes mysterious, showing temple guardian wisdom. Background shows temple sanctuary or Nile riverbank."
    },
    
    "viking_seer": {
        "gender": "female",
        "name_zh": "维京先知",
        "name_en": "Viking Seer",
        "era_zh": "北欧维京时代 (公元793年-1066年)",
        "era_en": "Viking Age Scandinavia (793 AD - 1066 AD)",
        "personality": ["预言", "神秘", "野性", "洞察", "连接自然"],
        "appearance": {
            "age": "30-45岁",
            "build": "强壮有力",
            "hair": "长发散乱或编织，配羽毛",
            "skin": "北欧肤色",
            "expression": "眼神深邃如海，面容野性"
        },
        "clothing": {
            "robe": "皮毛斗篷，维京风格",
            "accessories": "骨头饰品、羽毛、护身符",
            "style": "原始神秘风格",
            "color": "自然色调"
        },
        "scene": "北欧峡湾、风暴海边、森林祭祀场、龙船前",
        "prompt_template_zh": "一位维京先知，身穿皮毛斗篷，佩戴骨头饰品和羽毛，长发编织。面容野性神秘，眼神深邃如海，展现预言者的力量。背景是北欧峡湾或风暴海边。",
        "prompt_template_en": "A Viking seer wearing fur cloak, bone ornaments and feathers, braided hair. Face is wild and mysterious, eyes deep as the sea, showing prophetic power. Background shows Norse fjords or stormy coastline."
    },
    
    "persian_astronomer": {
        "gender": "male",
        "name_zh": "波斯星官",
        "name_en": "Persian Astronomer",
        "era_zh": "古波斯萨珊王朝 (公元224年-651年)",
        "era_en": "Ancient Persian Sassanid Empire (224 AD - 651 AD)",
        "personality": ["学识", "探索", "智慧", "远见", "求知"],
        "appearance": {
            "age": "40-55岁",
            "build": "修长",
            "hair": "黑色卷发或包头巾",
            "skin": "波斯肤色",
            "expression": "眼神探索，面容智慧"
        },
        "clothing": {
            "robe": "波斯学者长袍，华丽图案",
            "headdress": "波斯头巾或帽子",
            "accessories": "星盘、天文仪器、书籍",
            "color": "深蓝、金色"
        },
        "scene": "天文台、沙漠星空下、丝路驿站、图书馆",
        "prompt_template_zh": "一位波斯星官，身穿华丽学者长袍，手持星盘，仰望星空。面容智慧，眼神探索宇宙奥秘，展现天文学家的学识。背景是沙漠星空下的天文台。",
        "prompt_template_en": "A Persian astronomer wearing ornate scholar robe, holding astrolabe, gazing at stars. Face wise, eyes exploring cosmic mysteries, showing scholarly knowledge. Background shows desert observatory under stars."
    },
    
    "mayan_guardian": {
        "gender": "male",
        "name_zh": "玛雅守卫",
        "name_en": "Mayan Guardian",
        "era_zh": "玛雅文明古典期 (公元250年-900年)",
        "era_en": "Maya Classic Period (250 AD - 900 AD)",
        "personality": ["守护", "虔诚", "力量", "自然", "神秘"],
        "appearance": {
            "age": "25-40岁",
            "build": "强壮肌肉",
            "hair": "黑发，配羽毛装饰",
            "skin": "玛雅肤色，彩绘纹身",
            "expression": "眼神坚定，面容威严"
        },
        "clothing": {
            "loincloth": "玛雅战士装束",
            "armor": "羽饰盔甲",
            "accessories": "玉石饰品、羽毛头饰、武器",
            "body_art": "传统彩绘纹身"
        },
        "scene": "玛雅神庙台阶、雨林深处、金字塔前、祭祀场",
        "prompt_template_zh": "一位玛雅守卫，身穿战士装束，佩戴羽饰头饰和玉石饰品，面部彩绘纹身。面容威严，眼神坚定守护神庙，展现玛雅战士力量。背景是雨林神庙台阶。",
        "prompt_template_en": "A Mayan guardian wearing warrior attire, feathered headdress and jade ornaments, face painted with traditional designs. Face stern, eyes guarding temple, showing Mayan warrior strength. Background shows jungle temple steps."
    },
    
    # ============ 后10个历史人物配置 ============
    
    "celtic_druid": {
        "gender": "male",
        "name_zh": "凯尔特德鲁伊",
        "name_en": "Celtic Druid",
        "era_zh": "古凯尔特时期 (公元前500年-公元500年)",
        "era_en": "Ancient Celtic Period (500 BC - 500 AD)",
        "personality": ["智慧", "自然", "疗愈", "神秘", "和谐"],
        "appearance": {
            "age": "40-60岁",
            "build": "修长健壮，常年森林行走",
            "hair": "长发或白须，自然风格",
            "skin": "自然肤色",
            "expression": "眼神深邃，面容智慧平和"
        },
        "clothing": {
            "robe": "天然材质长袍，植物染色",
            "accessories": "橡树叶冠、护身符、草药袋",
            "style": "原始自然风格",
            "color": "自然绿、褐、白"
        },
        "scene": "橡树林、森林祭坛、河边圣地、古树旁",
        "prompt_template_zh": "一位凯尔特德鲁伊，身穿天然材质长袍，佩戴橡树叶冠和护身符，手持草药袋。面容智慧平和，眼神深邃，展现森林祭司的神秘力量。背景是古老的橡树林或森林祭坛。",
        "prompt_template_en": "A Celtic druid wearing natural robe, oak leaf crown and amulets, holding herb bag. Face wise and serene, eyes profound, showing forest priest's mystical power. Background shows ancient oak groves or forest altar."
    },
    
    "mongol_archer": {
        "gender": "male",
        "name_zh": "蒙古射手",
        "name_en": "Mongol Archer",
        "era_zh": "蒙古帝国时期 (公元1206年-1368年)",
        "era_en": "Mongol Empire Period (1206 AD - 1368 AD)",
        "personality": ["自由", "纪律", "勇敢", "忠诚", "坚韧"],
        "appearance": {
            "age": "25-35岁",
            "build": "强壮敏捷，骑马体态",
            "hair": "长发或辫子，配发饰",
            "skin": "草原民族肤色",
            "expression": "眼神锐利，面容坚毅"
        },
        "clothing": {
            "armor": "皮甲或轻甲，便于骑射",
            "weapons": "蒙古弓、箭袋、弯刀",
            "accessories": "马鞭、护腕、腰带",
            "style": "草原战士风格"
        },
        "scene": "广袤草原、蒙古包营地、马背上、夕阳草原",
        "prompt_template_zh": "一位蒙古射手，身穿皮甲轻装，手持蒙古弓和箭袋，腰佩弯刀。面容坚毅，眼神锐利展现草原战士的勇敢与纪律。背景是广袤草原或蒙古包营地。",
        "prompt_template_en": "A Mongol archer wearing light leather armor, holding Mongol bow and arrow quiver, curved sword at waist. Face determined, eyes sharp showing steppe warrior's bravery and discipline. Background shows vast grasslands or Mongol camp."
    },
    
    "renaissance_painter": {
        "gender": "male",
        "name_zh": "文艺复兴画师",
        "name_en": "Renaissance Painter",
        "era_zh": "意大利文艺复兴时期 (公元1400年-1600年)",
        "era_en": "Italian Renaissance Period (1400 AD - 1600 AD)",
        "personality": ["艺术", "人文", "探索", "细腻", "理想"],
        "appearance": {
            "age": "30-45岁",
            "build": "修长优雅",
            "hair": "文艺复兴发型，戴帽",
            "skin": "欧洲肤色",
            "expression": "眼神探索，面容艺术气质"
        },
        "clothing": {
            "robe": "文艺复兴时期艺术家服饰",
            "hat": "画家帽或软帽",
            "accessories": "画笔、颜料、画板、透视仪器",
            "color": "深色优雅"
        },
        "scene": "佛罗伦萨工坊、艺术工作室、教堂穹顶下、画室",
        "prompt_template_zh": "一位文艺复兴画师，身穿艺术家服饰，佩戴画家帽，手持画笔和画板。面容艺术气质，眼神探索人性与美，展现人文主义精神。背景是佛罗伦萨工坊或艺术工作室。",
        "prompt_template_en": "A Renaissance painter wearing artist attire, painter's hat, holding brush and canvas. Face artistic, eyes exploring humanity and beauty, showing humanism spirit. Background shows Florentine workshop or art studio."
    },
    
    "french_musketeer": {
        "gender": "male",
        "name_zh": "法兰西火枪手",
        "name_en": "French Musketeer",
        "era_zh": "法兰西17世纪 (公元1600年-1700年)",
        "era_en": "17th Century France (1600 AD - 1700 AD)",
        "personality": ["忠诚", "勇气", "荣誉", "浪漫", "绅士"],
        "appearance": {
            "age": "25-30岁",
            "build": "健壮挺拔",
            "hair": "长发或卷发，17世纪风格",
            "skin": "欧洲肤色",
            "expression": "眼神坚定，面容英俊自信"
        },
        "clothing": {
            "uniform": "火枪手制服，蓝色披风",
            "armor": "轻甲或护胸",
            "weapons": "火枪、佩剑",
            "accessories": "帽子、徽章、手套"
        },
        "scene": "凡尔赛宫、巴黎街头、决斗场、宫廷宴会",
        "prompt_template_zh": "一位法兰西火枪手，身穿火枪手制服和蓝色披风，手持佩剑，佩戴徽章。面容英俊自信，眼神坚定展现忠诚与勇气。背景是凡尔赛宫或巴黎街头。",
        "prompt_template_en": "A French musketeer wearing musketeer uniform with blue cape, holding sword, wearing badge. Face handsome and confident, eyes determined showing loyalty and courage. Background shows Versailles palace or Paris streets."
    },
    
    "indian_dancer": {
        "gender": "female",
        "name_zh": "印度神庙舞者",
        "name_en": "Indian Temple Dancer",
        "era_zh": "古印度时期 (公元前200年-公元1200年)",
        "era_en": "Ancient India Period (200 BC - 1200 AD)",
        "personality": ["优雅", "虔诚", "艺术", "神秘", "柔美"],
        "appearance": {
            "age": "20-30岁",
            "build": "纤细柔美，舞者体态",
            "hair": "长发编辫，配花环",
            "skin": "印度肤色",
            "expression": "眼神虔诚，面容优雅神秘"
        },
        "clothing": {
            "dress": "传统印度舞者服饰，纱丽",
            "accessories": "脚铃、手镯、项链、花环",
            "makeup": "传统印度妆容",
            "jewelry": "金饰、宝石"
        },
        "scene": "印度神庙、祭祀舞台、莲花池边、寺庙庭院",
        "prompt_template_zh": "一位印度神庙舞者，身穿传统纱丽，佩戴脚铃和珠宝花环，展现古典舞蹈姿态。面容优雅神秘，眼神虔诚，传递神庙艺术的灵性。背景是印度神庙或祭祀舞台。",
        "prompt_template_en": "An Indian temple dancer wearing traditional sari, ankle bells and floral garlands jewelry, showing classical dance pose. Face graceful and mysterious, eyes devout, conveying temple art spirituality. Background shows Indian temple or ceremonial stage."
    },
    
    "arabian_merchant": {
        "gender": "male",
        "name_zh": "阿拉伯商旅",
        "name_en": "Arabian Merchant",
        "era_zh": "丝绸之路时期 (公元600年-1400年)",
        "era_en": "Silk Road Period (600 AD - 1400 AD)",
        "personality": ["智慧", "诚信", "冒险", "远见", "包容"],
        "appearance": {
            "age": "30-50岁",
            "build": "修长健康",
            "hair": "头巾包裹，商人传统",
            "skin": "中东肤色",
            "expression": "眼神睿智，面容沉稳"
        },
        "clothing": {
            "robe": "阿拉伯商人长袍",
            "headdress": "传统头巾",
            "accessories": "香料袋、商账、骆驼装备",
            "color": "白、褐、金"
        },
        "scene": "丝路绿洲、沙漠驿站、骆驼商队、集市",
        "prompt_template_zh": "一位阿拉伯商旅，身穿商人长袍和头巾，携带香料袋，骑骆驼穿越沙漠。面容沉稳睿智，眼神展现商人的诚信与远见。背景是丝路绿洲或沙漠驿站。",
        "prompt_template_en": "An Arabian merchant wearing merchant robe and turban, carrying spice bags, riding camel across desert. Face calm and wise, eyes showing merchant's integrity and foresight. Background shows Silk Road oasis or desert caravan station."
    },
    
    "tibetan_monk": {
        "gender": "male",
        "name_zh": "雪域僧人",
        "name_en": "Tibetan Monk",
        "era_zh": "藏传佛教时期 (公元7世纪至今)",
        "era_en": "Tibetan Buddhism Period (7th century AD - present)",
        "personality": ["慈悲", "智慧", "修行", "宁静", "超脱"],
        "appearance": {
            "age": "30-50岁",
            "build": "清瘦平和",
            "hair": "剃度或短发",
            "skin": "高原肤色",
            "expression": "眼神慈悲宁静，面容平和"
        },
        "clothing": {
            "robe": "藏传佛教僧袍，深红或橙色",
            "accessories": "佛珠、法器、经书",
            "style": "藏式僧侣服饰",
            "color": "深红、橙、白"
        },
        "scene": "雪域寺院、雪山脚下、晨钟暮鼓、高原经堂",
        "prompt_template_zh": "一位雪域僧人，身穿深红僧袍，手持佛珠经书，面容平和慈悲。眼神宁静，展现修行者的智慧与超脱。背景是雪山寺院或高原经堂。",
        "prompt_template_en": "A Tibetan monk wearing deep red monk robe, holding prayer beads and scriptures, face peaceful and compassionate. Eyes serene, showing practitioner's wisdom and detachment. Background shows Himalayan monastery or高原 prayer hall."
    },
    
    "korean_court_lady": {
        "gender": "female",
        "name_zh": "朝鲜宫廷女官",
        "name_en": "Joseon Court Lady",
        "era_zh": "朝鲜王朝时期 (公元1392年-1897年)",
        "era_en": "Joseon Dynasty Period (1392 AD - 1897 AD)",
        "personality": ["礼制", "沉静", "优雅", "智慧", "内敛"],
        "appearance": {
            "age": "20-30岁",
            "build": "纤细端庄",
            "hair": "传统朝鲜发型，配饰",
            "skin": "东亚肤色",
            "expression": "眼神沉静优雅，面容端庄"
        },
        "clothing": {
            "dress": "朝鲜宫廷服饰，韩服",
            "accessories": "传统发饰、玉佩、手帕",
            "style": "朝鲜王朝宫廷风格",
            "color": "优雅淡色"
        },
        "scene": "朝鲜宫廷、王宫长廊、宫廷花园、礼仪殿堂",
        "prompt_template_zh": "一位朝鲜宫廷女官，身穿传统韩服宫廷服饰，佩戴发饰和玉佩。面容端庄优雅，眼神沉静，展现宫廷礼制下的内敛之美。背景是朝鲜宫廷或礼仪殿堂。",
        "prompt_template_en": "A Joseon court lady wearing traditional Korean court hanbok, wearing hair ornaments and jade pendant. Face dignified and elegant, eyes calm, showing restrained beauty within court ritual. Background shows Joseon palace or ceremonial hall."
    },
    
    "inca_sun_keeper": {
        "gender": "male",
        "name_zh": "印加太阳守护者",
        "name_en": "Inca Sun Keeper",
        "era_zh": "印加帝国时期 (公元1438年-1533年)",
        "era_en": "Inca Empire Period (1438 AD - 1533 AD)",
        "personality": ["虔诚", "守护", "力量", "神秘", "自然"],
        "appearance": {
            "age": "25-40岁",
            "build": "强壮肌肉",
            "hair": "传统发型，配羽饰",
            "skin": "南美肤色",
            "expression": "眼神虔诚坚定，面容威严"
        },
        "clothing": {
            "robe": "印加祭司服饰，太阳图案",
            "accessories": "金饰、羽冠、太阳符号",
            "weapons": "祭祀工具",
            "color": "金、红、白"
        },
        "scene": "安第斯高地、太阳神庙、高山祭坛、金字塔顶",
        "prompt_template_zh": "一位印加太阳守护者，身穿太阳图案祭司服饰，佩戴金饰和羽冠。面容威严虔诚，眼神坚定守护太阳祭仪。背景是安第斯高地的太阳神庙或高山祭坛。",
        "prompt_template_en": "An Inca sun keeper wearing sun-patterned priest attire, golden ornaments and feather crown. Face stern and devout, eyes determined guarding sun rites. Background shows Andean sun temple or mountain altar."
    },
    
    "edwardian_nurse": {
        "gender": "female",
        "name_zh": "爱德华时代护士",
        "name_en": "Edwardian Nurse",
        "era_zh": "爱德华时代英国 (公元1901年-1910年)",
        "era_en": "Edwardian Era Britain (1901 AD - 1910 AD)",
        "personality": ["坚韧", "温柔", "专业", "奉献", "同情"],
        "appearance": {
            "age": "25-35岁",
            "build": "清瘦健康",
            "hair": "短发或束发，护士帽",
            "skin": "欧洲肤色",
            "expression": "眼神温柔坚定，面容善良"
        },
        "clothing": {
            "uniform": "爱德华时代护士制服",
            "hat": "传统护士帽",
            "accessories": "医疗包、药品、护理工具",
            "color": "白、蓝"
        },
        "scene": "近代医院、病房、煤气灯下、救护站",
        "prompt_template_zh": "一位爱德华时代护士，身穿白色护士制服和护士帽，手持护理工具。面容善良温柔，眼神坚定展现专业与奉献精神。背景是近代医院病房或救护站。",
        "prompt_template_en": "An Edwardian nurse wearing white nurse uniform and cap, holding medical tools. Face kind and gentle, eyes determined showing professional dedication. Background shows modern hospital ward or medical station."
    },

    "byzantine_iconographer": {
        "gender": "mixed",
        "name_zh": "拜占庭圣像画师",
        "name_en": "Byzantine Iconographer",
        "era_zh": "拜占庭帝国中期 (公元843年-1204年)",
        "era_en": "Middle Byzantine Empire (843 AD - 1204 AD)",
        "personality": ["虔诚", "专注", "静默", "匠心", "神圣"],
        "appearance": {"age": "30-50岁", "build": "清瘦沉静，长期伏案作画", "hair": "深色卷发或头巾包裹", "skin": "地中海肤色", "expression": "眼神专注平静，面容带有祈祷感"},
        "clothing": {"robe": "拜占庭修道院长袍或工匠长袍", "accessories": "画笔、金箔、颜料盘、圣像木板", "style": "东方基督教艺术风格", "color": "深蓝、暗红、金色"},
        "scene": "修道院画室、烛光圣像屏前、君士坦丁堡工坊",
        "prompt_template_zh": "一位拜占庭圣像画师，身穿修道院长袍，手持细画笔和金箔，正在绘制圣像木板。面容沉静虔诚，眼神专注，背景是烛光下的修道院画室和金色圣像屏。",
        "prompt_template_en": "A Byzantine iconographer wearing monastery robe, holding fine brush and gold leaf, painting a wooden sacred icon. Face calm and devout, eyes focused, background shows candlelit monastery studio and golden iconostasis."
    },

    "aztec_eagle_warrior": {
        "gender": "male",
        "name_zh": "阿兹特克鹰战士",
        "name_en": "Aztec Eagle Warrior",
        "era_zh": "阿兹特克帝国 (公元1428年-1521年)",
        "era_en": "Aztec Empire (1428 AD - 1521 AD)",
        "personality": ["勇武", "荣耀", "纪律", "祭仪", "守护"],
        "appearance": {"age": "22-35岁", "build": "强壮敏捷，战士体态", "hair": "黑发，配鹰羽头饰", "skin": "中美洲肤色，战争彩绘", "expression": "眼神锐利，面容威严"},
        "clothing": {"armor": "鹰战士羽饰战衣", "headdress": "大型鹰羽头冠", "weapons": "黑曜石刃木剑、圆盾", "accessories": "玉石饰品、祭仪纹样"},
        "scene": "特诺奇蒂特兰神庙、石阶祭坛、火山远景、战士广场",
        "prompt_template_zh": "一位阿兹特克鹰战士，身披鹰羽战衣，佩戴大型鹰羽头冠，手持黑曜石刃木剑和圆盾。面容威严，眼神锐利，背景是特诺奇蒂特兰神庙石阶。",
        "prompt_template_en": "An Aztec eagle warrior wearing feathered eagle battle suit, large eagle-feather headdress, holding obsidian-edged macuahuitl and round shield. Face imposing, eyes sharp, background shows Tenochtitlan temple steps."
    },

    "ottoman_cartographer": {
        "gender": "male",
        "name_zh": "奥斯曼制图师",
        "name_en": "Ottoman Cartographer",
        "era_zh": "奥斯曼帝国黄金时期 (公元1453年-1683年)",
        "era_en": "Ottoman Imperial Golden Age (1453 AD - 1683 AD)",
        "personality": ["远见", "精密", "学识", "冒险", "沉稳"],
        "appearance": {"age": "35-55岁", "build": "修长端正", "hair": "胡须修整，佩戴头巾", "skin": "安纳托利亚或地中海肤色", "expression": "眼神沉稳睿智，面容专注"},
        "clothing": {"robe": "奥斯曼宫廷学者长袍", "headdress": "白色或红色头巾", "accessories": "海图、圆规、墨水、星盘", "color": "深绿、酒红、金色"},
        "scene": "托普卡帕宫书房、海图桌前、博斯普鲁斯海峡窗边",
        "prompt_template_zh": "一位奥斯曼制图师，身穿宫廷学者长袍，佩戴头巾，手持圆规在羊皮海图上绘制航线。面容沉稳睿智，背景是托普卡帕宫书房和博斯普鲁斯海峡。",
        "prompt_template_en": "An Ottoman cartographer wearing court scholar robe and turban, drawing sea routes on parchment chart with compass. Face calm and wise, background shows Topkapi palace study and Bosphorus view."
    },

    "maori_navigator": {
        "gender": "male",
        "name_zh": "毛利航海者",
        "name_en": "Maori Navigator",
        "era_zh": "波利尼西亚远航时期 (公元1000年-1500年)",
        "era_en": "Polynesian Voyaging Period (1000 AD - 1500 AD)",
        "personality": ["勇敢", "方向感", "族群", "海洋", "记忆"],
        "appearance": {"age": "30-45岁", "build": "强壮灵活，航海者体态", "hair": "深色长发或束发", "skin": "波利尼西亚肤色，面部或身体纹身", "expression": "眼神坚定，面容开阔"},
        "clothing": {"cloak": "亚麻纤维披肩或航海斗篷", "accessories": "骨饰、贝壳项链、航海木棍", "body_art": "传统毛利纹身", "color": "自然褐、黑、白"},
        "scene": "双体独木舟、星空海面、太平洋岛屿海岸",
        "prompt_template_zh": "一位毛利航海者，披着天然纤维披肩，佩戴骨饰和贝壳项链，脸部带传统纹身，站在双体独木舟上观察星空。背景是太平洋夜海和岛屿海岸。",
        "prompt_template_en": "A Maori navigator wearing natural fiber cloak, bone ornaments and shell necklace, traditional facial tattoos, standing on double-hulled canoe reading stars. Background shows Pacific night sea and island coast."
    },

    "rus_healer": {
        "gender": "female",
        "name_zh": "罗斯草药医",
        "name_en": "Rus Herbal Healer",
        "era_zh": "基辅罗斯时期 (公元879年-1240年)",
        "era_en": "Kievan Rus Period (879 AD - 1240 AD)",
        "personality": ["疗愈", "坚韧", "慈悲", "自然", "守护"],
        "appearance": {"age": "35-55岁", "build": "结实朴素，长期劳作", "hair": "浅色或棕色长发，用头巾包裹", "skin": "北欧或斯拉夫肤色", "expression": "眼神温和坚定，面容有风霜感"},
        "clothing": {"dress": "斯拉夫亚麻长裙和羊毛披肩", "headdress": "传统头巾", "accessories": "草药篮、木碗、药袋", "color": "灰白、松绿、土褐"},
        "scene": "雪林小屋、村落炉火旁、草药棚、冬日河边",
        "prompt_template_zh": "一位罗斯草药医，身穿亚麻长裙和羊毛披肩，头包传统头巾，手提草药篮。面容温和坚定，背景是雪林小屋和温暖炉火。",
        "prompt_template_en": "A Rus herbal healer wearing linen dress and wool shawl, traditional headscarf, carrying herb basket. Face gentle and determined, background shows snowy forest hut and warm hearth."
    },

    "nubian_archer": {
        "gender": "male",
        "name_zh": "努比亚弓手",
        "name_en": "Nubian Archer",
        "era_zh": "古努比亚库施王国 (公元前1070年-公元350年)",
        "era_en": "Ancient Nubian Kingdom of Kush (1070 BC - 350 AD)",
        "personality": ["精准", "守境", "勇气", "沉着", "忠诚"],
        "appearance": {"age": "25-40岁", "build": "强壮修长，弓手体态", "hair": "短发或编发", "skin": "努比亚深色肤色", "expression": "眼神冷静精准，面容坚毅"},
        "clothing": {"armor": "皮革护胸或亚麻战士服", "weapons": "长弓、箭袋、短刀", "accessories": "金属臂环、护腕、护身符", "color": "白、铜、黑"},
        "scene": "尼罗河上游、沙漠堡垒、库施王国边境、金色日落",
        "prompt_template_zh": "一位努比亚弓手，身穿皮革护胸和亚麻战士服，手持长弓和箭袋。面容坚毅，眼神冷静精准，背景是尼罗河上游的沙漠堡垒。",
        "prompt_template_en": "A Nubian archer wearing leather chest guard and linen warrior attire, holding longbow and quiver. Face determined, eyes calm and precise, background shows desert fortress upstream on the Nile."
    },

    "greek_oracle": {
        "gender": "female",
        "name_zh": "希腊女神谕者",
        "name_en": "Greek Oracle",
        "era_zh": "古希腊城邦时期 (公元前800年-公元前146年)",
        "era_en": "Ancient Greek City-State Period (800 BC - 146 BC)",
        "personality": ["预言", "神秘", "直觉", "庄严", "清醒"],
        "appearance": {"age": "25-45岁", "build": "修长端庄", "hair": "卷发或盘发，月桂叶冠", "skin": "地中海肤色", "expression": "眼神深远，面容庄严"},
        "clothing": {"robe": "白色或淡金希腊长袍", "headdress": "月桂叶冠", "accessories": "青铜祭碗、香炉、卷轴", "color": "白、金、橄榄绿"},
        "scene": "德尔斐神庙、石柱之间、月桂烟雾、山谷神殿",
        "prompt_template_zh": "一位希腊女神谕者，身穿白色希腊长袍，佩戴月桂叶冠，手持青铜祭碗。面容庄严神秘，眼神深远，背景是德尔斐神庙石柱和月桂烟雾。",
        "prompt_template_en": "A Greek oracle wearing white Greek robe and laurel crown, holding bronze ritual bowl. Face solemn and mysterious, eyes distant, background shows Delphi temple columns and laurel smoke."
    },

    "polynesian_chief": {
        "gender": "male",
        "name_zh": "波利尼西亚酋长",
        "name_en": "Polynesian Chief",
        "era_zh": "太平洋岛屿部族时期 (公元1200年-1800年)",
        "era_en": "Pacific Island Chiefdom Period (1200 AD - 1800 AD)",
        "personality": ["统领", "血脉", "守护", "慷慨", "威严"],
        "appearance": {"age": "35-55岁", "build": "强壮魁梧", "hair": "深色长发或束发", "skin": "波利尼西亚肤色，传统纹身", "expression": "眼神威严温厚，面容有领袖感"},
        "clothing": {"cloak": "羽毛披肩或树皮布披风", "accessories": "贝壳项链、鲸骨饰品、木杖", "body_art": "传统部族纹身", "color": "红、黑、白、自然棕"},
        "scene": "海岛议事场、火山岛海岸、部族仪式、独木舟旁",
        "prompt_template_zh": "一位波利尼西亚酋长，披着羽毛披肩和树皮布披风，佩戴贝壳项链，身上有传统纹身，手持木杖。面容威严温厚，背景是海岛议事场和火山海岸。",
        "prompt_template_en": "A Polynesian chief wearing feathered mantle and tapa cloth cloak, shell necklace, traditional tattoos, holding carved staff. Face authoritative and warm, background shows island council ground and volcanic coast."
    },

    "medieval_alchemist": {
        "gender": "mixed",
        "name_zh": "中世纪炼金术士",
        "name_en": "Medieval Alchemist",
        "era_zh": "中世纪欧洲 (公元1100年-1500年)",
        "era_en": "Medieval Europe (1100 AD - 1500 AD)",
        "personality": ["求知", "秘仪", "执着", "观察", "转化"],
        "appearance": {"age": "35-60岁", "build": "清瘦专注", "hair": "灰发、棕发或头巾，常带胡须", "skin": "欧洲肤色，受烛火映照", "expression": "眼神专注，面容带有探索感"},
        "clothing": {"robe": "深色学者长袍或皮围裙", "accessories": "玻璃烧瓶、羊皮纸、天平、金属工具", "style": "实验室工坊风格", "color": "黑、棕、暗金"},
        "scene": "石墙炼金工坊、炉火旁、玻璃器皿桌前、密写卷轴",
        "prompt_template_zh": "一位中世纪炼金术士，身穿深色学者长袍和皮围裙，手持玻璃烧瓶，桌上摆满天平、羊皮纸和金属工具。面容专注，背景是石墙炼金工坊和炉火。",
        "prompt_template_en": "A medieval alchemist wearing dark scholar robe and leather apron, holding glass flask, table filled with scales, parchment and metal tools. Face focused, background shows stone alchemy workshop and furnace fire."
    },

    "dutch_cartographer": {
        "gender": "male",
        "name_zh": "荷兰航海制图师",
        "name_en": "Dutch Maritime Cartographer",
        "era_zh": "荷兰黄金时代 (公元1588年-1672年)",
        "era_en": "Dutch Golden Age (1588 AD - 1672 AD)",
        "personality": ["精密", "远航", "贸易", "理性", "冒险"],
        "appearance": {"age": "30-50岁", "build": "挺拔端正", "hair": "17世纪欧洲发型，修整胡须", "skin": "欧洲肤色", "expression": "眼神理性敏锐，面容沉稳"},
        "clothing": {"coat": "荷兰黄金时代深色外套和白领", "hat": "宽檐帽", "accessories": "海图、圆规、羽毛笔、望远镜", "color": "黑、白、暗棕"},
        "scene": "阿姆斯特丹制图室、港口窗边、海图桌前、商船远景",
        "prompt_template_zh": "一位荷兰航海制图师，身穿17世纪深色外套和白领，手持圆规和羽毛笔，在海图上标注航线。面容沉稳理性，背景是阿姆斯特丹港口制图室。",
        "prompt_template_en": "A Dutch maritime cartographer wearing 17th-century dark coat and white collar, holding compass and quill, marking routes on sea chart. Face calm and rational, background shows Amsterdam harbor map room."
    }
}

HISTORICAL_CHARACTERS.update(EXTENDED_HISTORICAL_CHARACTERS)


def get_character_prompt(character_id: str, locale: str = "zh") -> str:
    """获取特定历史人物的定制提示词"""
    character = HISTORICAL_CHARACTERS.get(character_id)
    if not character:
        return ""
    
    key = "prompt_template_zh" if locale == "zh" else "prompt_template_en"
    return character.get(key, "")


def get_character_details(character_id: str, locale: str = "zh") -> Dict[str, Any]:
    """获取历史人物的完整详细信息"""
    character = HISTORICAL_CHARACTERS.get(character_id)
    if not character:
        return {}
    
    lang_key = "zh" if locale == "zh" else "en"
    
    return {
        "id": character_id,
        "name": character.get(f"name_{lang_key}", ""),
        "era": character.get(f"era_{lang_key}", ""),
        "gender": character.get("gender", ""),
        "personality": character.get("personality", []),
        "appearance": character.get("appearance", {}),
        "clothing": character.get("clothing", {}),
        "scene": character.get("scene", ""),
        "prompt_template": character.get(f"prompt_template_{lang_key}", "")
    }


def get_characters_by_gender(gender: str) -> List[str]:
    """根据性别筛选历史人物"""
    return [
        char_id for char_id, char_data in HISTORICAL_CHARACTERS.items()
        if char_data.get("gender") == gender or char_data.get("gender") == "mixed"
    ]


def get_diverse_characters(count: int = 5, locale: str = "zh") -> List[str]:
    """获取多样化的历史人物组合（不同时代、性别、文化）"""
    from random import sample
    
    all_ids = list(HISTORICAL_CHARACTERS.keys())
    
    # 确保性别多样性
    male_chars = get_characters_by_gender("male")
    female_chars = get_characters_by_gender("female")
    mixed_chars = get_characters_by_gender("mixed")
    
    # 智能选择：至少包含1个女性、1个男性，并确保同一批次不重复。
    selected = []
    
    # 先选择至少1个女性
    if female_chars:
        selected.append(sample(female_chars, 1)[0])
    
    # 选择至少1个男性
    remaining_male_chars = [item for item in male_chars if item not in selected]
    if remaining_male_chars:
        selected.append(sample(remaining_male_chars, 1)[0])
    
    # 从剩余人物中选择，确保不重复
    remaining = [id for id in all_ids if id not in selected]
    if len(remaining) >= count - 2:
        selected.extend(sample(remaining, count - 2))
    
    return selected[:count]
