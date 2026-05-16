export const identityImages = {
  oracle: "url('https://images.unsplash.com/photo-1518709268805-4e9042af2176?auto=format&fit=crop&w=900&q=80')",
  wanderer: "url('https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=900&q=80')",
  knight: "url('https://images.unsplash.com/photo-1519074069444-1ba4fff66d16?auto=format&fit=crop&w=900&q=80')",
  assassin: "url('https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=80')"
};

export const archiveItems = [
  {
    id: "silent-knight",
    name: "沉默骑士",
    time: "创建于 今天",
    image: identityImages.knight,
    summary: "你曾守护一座被遗忘的边境城堡。沉默并不是软弱，而是贯穿多世的誓言。今生的你，依然会在无人看见时守护最重要的东西。"
  },
  {
    id: "astral-oracle",
    name: "星界先知",
    time: "创建于 Apr 27",
    image: identityImages.oracle,
    summary: "你曾解读星辰的运行，在战争开始前向国王发出警示。你的天赋是预见未来，而你的负担，是在他人相信之前就知道太多。"
  },
  {
    id: "desert-wanderer",
    name: "荒原旅人",
    time: "创建于 Apr 27",
    image: identityImages.wanderer,
    summary: "你曾穿越无尽沙丘，手中的地图一半来自记忆，一半来自梦境。你不属于任何一座城市，因为道路本身就是你的归宿。"
  }
];

export const questions = [
  {
    title: "哪一个世界最先吸引你？",
    options: ["古老城堡", "星光神殿", "荒漠道路", "月夜城市"]
  },
  {
    title: "你听见远方传来的声音，它更像什么？",
    options: ["战场号角", "神殿钟声", "商旅驼铃", "雨夜低语"]
  },
  {
    title: "选择你的视觉风格。",
    options: ["暗黑史诗", "星辰神秘", "东方幻想", "赛博未来"]
  },
  {
    title: "你愿意跨越多世守护什么？",
    options: ["爱", "真相", "家园", "权力"]
  },
  {
    title: "你更被哪种结局吸引？",
    options: ["英雄史诗", "浪漫传奇", "悲剧美学", "治愈重生"]
  },
  {
    title: "选择一个象征。",
    options: ["剑", "月亮", "地图", "王冠"]
  },
  {
    title: "你最想揭开什么？",
    options: ["身份", "故事", "命运", "秘密"]
  }
];
