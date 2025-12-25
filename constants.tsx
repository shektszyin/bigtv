
import { WordPack } from './types';

export const DEFAULT_WORD_PACKS: WordPack[] = [
  {
    id: 'general',
    name: { en: 'Daily Life', zh: '日常生活' },
    color: 'from-[#6366f1] to-[#a855f7]',
    icon: '🏠',
    words: [
      { en: 'Brushing Teeth', zh: '刷牙' }, { en: 'Sleeping', zh: '睡覺' },
      { en: 'Cooking', zh: '煮飯' }, { en: 'Driving', zh: '揸車' },
      { en: 'Showering', zh: '沖涼' }, { en: 'On the phone', zh: '用電話' },
      { en: 'Drinking Coffee', zh: '飲咖啡' }, { en: 'Reading', zh: '睇書' },
      { en: 'Doing Laundry', zh: '洗衫' }, { en: 'Ordering Food', zh: '叫外賣' },
      { en: 'Watching Netflix', zh: '睇片' }, { en: 'Working out', zh: '做運動' }
    ]
  },
  {
    id: 'hk',
    name: { en: 'Hong Kong', zh: '香港元素' },
    color: 'from-[#f43f5e] to-[#fb923c]',
    icon: '🏙️',
    words: [
      { en: 'Pineapple Bun', zh: '菠蘿包' }, { en: 'Star Ferry', zh: '天星小輪' },
      { en: 'Octopus Card', zh: '八達通' }, { en: 'Egg Tart', zh: '蛋撻' },
      { en: 'Tea Restaurant', zh: '茶餐廳' }, { en: 'Ding Ding', zh: '電車' },
      { en: 'Hot Pot', zh: '打邊爐' }, { en: 'Milk Tea', zh: '奶茶' },
      { en: 'Curry Fish Balls', zh: '咖哩魚蛋' }, { en: 'Lion Rock', zh: '獅子山' },
      { en: 'Peak Tram', zh: '山頂纜車' }, { en: 'Mong Kok', zh: '旺角' }
    ]
  },
  {
    id: 'movies',
    name: { en: 'Movies & TV', zh: '影視綜藝' },
    color: 'from-[#d946ef] to-[#6366f1]',
    icon: '🎬',
    words: [
      { en: 'Spider-Man', zh: '蜘蛛俠' }, { en: 'Harry Potter', zh: '哈利波特' },
      { en: 'Titanic', zh: '鐵達尼號' }, { en: 'Avatar', zh: '阿凡達' },
      { en: 'Joker', zh: '小丑' }, { en: 'Frozen', zh: '魔雪奇緣' },
      { en: 'Squid Game', zh: '魷魚遊戲' }, { en: 'Avengers', zh: '復仇者聯盟' },
      { en: 'Inception', zh: '潛行凶間' }, { en: 'Iron Man', zh: '鐵甲奇俠' }
    ]
  },
  {
    id: 'actions',
    name: { en: 'Actions', zh: '動作指令' },
    color: 'from-[#10b981] to-[#3b82f6]',
    icon: '🏃',
    words: [
      { en: 'Swimming', zh: '游水' }, { en: 'Dancing', zh: '跳舞' },
      { en: 'Skipping Rope', zh: '跳繩' }, { en: 'Climbing', zh: '爬山' },
      { en: 'Weightlifting', zh: '舉重' }, { en: 'Yoga', zh: '瑜伽' },
      { en: 'Bowling', zh: '打保齡球' }, { en: 'Surfing', zh: '衝浪' }
    ]
  },
  {
    id: 'magic',
    name: { en: 'AI Magic', zh: 'AI 驚喜' },
    color: 'from-[#f59e0b] to-[#ef4444]',
    icon: '✨',
    words: [] 
  }
];

export const I18N = {
  en: {
    title: 'CHARADES',
    play: 'Play Now',
    custom: 'Customize',
    settings: 'Settings',
    team: 'Team',
    rounds: 'Rounds',
    timeLimit: 'Time',
    difficulty: 'Level',
    wordPacks: 'Choose Topics',
    start: 'Start Game',
    next: 'Next',
    back: 'Back',
    correct: 'Got it!',
    skip: 'Pass',
    timesUp: "Time's Up!",
    ready: 'Get Ready!',
    tapToStart: 'Tap to Start',
    summary: 'Round Recap',
    scoreboard: 'Leaderboard',
    winner: 'The Winner!',
    draw: 'It\'s a Tie!',
    congrats: 'Well Played!',
    home: 'Home',
    restart: 'New Game',
    sec: 's',
    easy: 'Chill',
    medium: 'Casual',
    hard: 'Hardcore',
    exit: 'Quit Game',
    exitConfirm: 'Ready to abandon the party?',
    loadingAI: 'Gemini is crafting unique words...',
    cancel: 'Stay',
    confirm: 'Quit',
    topics: 'Quick Topics'
  },
  zh: {
    title: '大電視',
    play: '立即開始',
    custom: '遊戲設定',
    settings: '設定',
    team: '隊伍',
    rounds: '總回合',
    timeLimit: '每輪時間',
    difficulty: '難度',
    wordPacks: '主題選擇',
    start: '開始遊戲',
    next: '下一步',
    back: '返回',
    correct: '答對了！',
    skip: '跳過',
    timesUp: '時間到！',
    ready: '準備好了嗎？',
    tapToStart: '點擊開始',
    summary: '本輪結算',
    scoreboard: '龍虎榜',
    winner: '全場總冠軍！',
    draw: '不分勝負！',
    congrats: '恭喜晒！',
    home: '主頁',
    restart: '再玩一局',
    sec: '秒',
    easy: '簡單',
    medium: '普通',
    hard: '困難',
    exit: '退出遊戲',
    exitConfirm: '真係要走？未玩夠喎！',
    loadingAI: 'Gemini 正在為您構思驚喜詞語...',
    cancel: '留低',
    confirm: '退出',
    topics: '熱門主題'
  }
};
