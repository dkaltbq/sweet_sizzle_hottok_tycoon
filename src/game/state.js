export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const MENUS = {
  honey: {
    id: "honey",
    name: "꿀호떡",
    cost: 100,
    price: 500,
    cookSpeed: 1.0,
    perfectWidth: 0.24,
    goodWidth: 0.46,
    spriteKey: "honeyDone",
  },
  seed: {
    id: "seed",
    name: "씨앗호떡",
    cost: 200,
    price: 900,
    cookSpeed: 1.05,
    perfectWidth: 0.22,
    goodWidth: 0.42,
    spriteKey: "seedDone",
    needsSeedTopping: true,
  },
  cheese: {
    id: "cheese",
    name: "치즈호떡",
    cost: 300,
    price: 1400,
    cookSpeed: 1.3,
    perfectWidth: 0.16,
    goodWidth: 0.34,
    spriteKey: "cheeseDone",
  },
};

export const DAY_CONFIGS = {
  1: {
    day: 1,
    duration: 90,
    goal: 3000,
    spawnInterval: 6.5,
    maxOrderQty: 1,
    allowedMenus: ["honey"],
    allowedCustomers: ["student", "grandma"],
    peakMultiplier: 1.0,
  },
  2: {
    day: 2,
    duration: 90,
    goal: 7500,
    spawnInterval: 5.5,
    maxOrderQty: 2,
    allowedMenus: ["honey", "seed"],
    allowedCustomers: ["student", "worker", "grandma"],
    peakMultiplier: 1.1,
  },
  3: {
    day: 3,
    duration: 90,
    goal: 15000,
    spawnInterval: 4.8,
    maxOrderQty: 2,
    allowedMenus: ["honey", "seed", "cheese"],
    allowedCustomers: ["student", "worker", "grandma"],
    peakMultiplier: 1.5, // 막판 피크타임 속도 1.5배
  },
};

export const UPGRADES = [
  {
    id: "griddle",
    name: "철판 증설",
    desc: "철판 화구 확장 (기본 최대 4구 / 무한 최대 6구)",
    maxLevel: 2,
    endlessMaxLevel: 4,
    costs: [1200, 2500, 4000, 6000],
    iconKey: "upGriddle",
  },
  {
    id: "burner",
    name: "고화력 버너",
    desc: "굽기 속도 레벨당 20% 상승",
    maxLevel: 1,
    endlessMaxLevel: 3,
    costs: [1500, 2800, 4500],
    iconKey: "upBurner",
  },
  {
    id: "brassPress",
    name: "황동 누르개",
    desc: "Perfect 판정 구간 25% 확장",
    maxLevel: 1,
    endlessMaxLevel: 1,
    costs: [1400],
    iconKey: "upBrass",
  },
  {
    id: "warmer",
    name: "보온 진열대",
    desc: "완성 호떡 임시 보관 칸 확장 (무한 최대 5개)",
    maxLevel: 3,
    endlessMaxLevel: 5,
    costs: [1000, 1600, 2200, 3200, 4500],
    iconKey: "upWarmer",
  },
];

export function getUpgradeMaxLevel(upgrade, isEndless) {
  return isEndless ? upgrade.endlessMaxLevel : upgrade.maxLevel;
}

export const CUSTOMER_TYPES = {
  student: {
    id: "student",
    name: "동네 학생",
    patience: 38,
    tipBonus: 1.0,
    prefers: ["honey", "seed"],
    sprites: { wait: "studentWait", happy: "studentHappy", angry: "studentAngry" },
  },
  worker: {
    id: "worker",
    name: "퇴근길 직장인",
    patience: 29,
    tipBonus: 1.5,
    prefers: ["seed", "cheese", "honey"],
    sprites: { wait: "workerWait", happy: "workerHappy", angry: "workerAngry" },
  },
  grandma: {
    id: "grandma",
    name: "단골 할머니",
    patience: 46,
    tipBonus: 1.0,
    prefers: ["honey", "seed"],
    sprites: { wait: "grandmaWait", happy: "grandmaHappy", angry: "grandmaAngry" },
  },
};

export function getDayConfig(day, isEndless = false) {
  if (!isEndless && DAY_CONFIGS[day]) {
    return DAY_CONFIGS[day];
  }
  return {
    day,
    duration: 90,
    goal: 15000 + Math.max(0, day - 3) * 3000,
    spawnInterval: Math.max(3.6, 4.6 - (day - 3) * 0.2),
    maxOrderQty: 3, // 무한모드 최대 3개 (4개 이상 불가)
    allowedMenus: ["honey", "seed", "cheese"],
    allowedCustomers: ["student", "worker", "grandma"],
    peakMultiplier: 1.35,
  };
}

export function createInitialState() {
  return {
    scene: "TITLE", // TITLE | PLAY | PAUSE | SHOP | ENDING
    showTutorial: false,
    isEndless: false,
    day: 1,
    timeLeft: DAY_CONFIGS[1].duration,
    daySales: 0,
    totalSales: 0,
    wallet: 0,
    servedCount: 0,
    perfectCount: 0,
    missedCount: 0,
    selectedTool: "dough", // dough | sugar | cheese | flipper | presser | seed | cup | trash | held_hotteok
    heldHotteok: null, // { menuId, judge }
    warmerSlots: [], // [{ menuId, judge }, ...] up to upgrades.warmer
    unlockedMenus: {
      honey: true,
      seed: false,
      cheese: false,
    },
    upgrades: {
      griddle: 0, // 0 -> 2 slots, 1 -> 3 slots, 2 -> 4 slots
      burner: 0,
      brassPress: 0,
      warmer: 0,
    },
    slots: [],
    customers: [null, null, null],
    spawnTimer: 1.2,
    effects: [], // floating texts / judge images
    mouse: { x: 0, y: 0 },
    lastDayPassed: false,
  };
}
