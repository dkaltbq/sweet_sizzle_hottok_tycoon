import { loadAllImages, AudioEngine } from "./assets.js";
import { CANVAS_W, CANVAS_H, getDayConfig, getUpgradeMaxLevel, MENUS, UPGRADES, createInitialState } from "./game/state.js";
import { initGriddleSlots, getGriddleLayout, updateCooking, handleSlotClick, addEffect } from "./game/cooking.js";
import { CUSTOMER_SLOTS, spawnCustomer, updateCustomers, serveCustomer } from "./game/customers.js";
import { HITBOXES, getShopCardRect, pointInRect, renderGame } from "./game/ui.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const audio = new AudioEngine();
let images = {};
let state = createInitialState();
let lastShopClickAt = 0;

function startDay(dayNum) {
  const cfg = getDayConfig(dayNum, state.isEndless);
  state.day = dayNum;
  state.timeLeft = cfg.duration;
  state.daySales = 0;
  state.heldHotteok = null;
  state.selectedTool = "dough";
  state.customers = [null, null, null];
  state.spawnTimer = 0.8;
  state.effects = [];
  if (dayNum >= 2) state.unlockedMenus.seed = true;
  if (dayNum >= 3) state.unlockedMenus.cheese = true;

  initGriddleSlots(state);
  spawnCustomer(state);
  state.scene = "PLAY";
  audio.startSizzle();
}

function finishDay() {
  audio.stopSizzle();
  if (!state.isEndless && state.day >= 3) {
    state.scene = "ENDING";
  } else {
    state.scene = "SHOP";
  }
}

function getCanvasCoords(evt) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_W / rect.width;
  const scaleY = CANVAS_H / rect.height;
  return {
    x: (evt.clientX - rect.left) * scaleX,
    y: (evt.clientY - rect.top) * scaleY,
  };
}

canvas.addEventListener("mousemove", (evt) => {
  state.mouse = getCanvasCoords(evt);
});

canvas.addEventListener("click", (evt) => {
  const { x, y } = getCanvasCoords(evt);
  audio.ensureCtx();

  if (state.scene === "TITLE") {
    if (state.showTutorial) {
      if (pointInRect(x, y, HITBOXES.tutorialClose) || x < 220 || x > 1060 || y < 95 || y > 635) {
        state.showTutorial = false;
      }
      return;
    }
    if (pointInRect(x, y, HITBOXES.titleStart)) {
      state = createInitialState();
      startDay(1);
    } else if (pointInRect(x, y, HITBOXES.titleTutorial)) {
      state.showTutorial = true;
    }
    return;
  }

  if (state.scene === "PAUSE") {
    if (pointInRect(x, y, HITBOXES.pauseResume)) {
      state.scene = "PLAY";
      audio.startSizzle();
    } else if (pointInRect(x, y, HITBOXES.pauseTitle)) {
      audio.stopSizzle();
      state = createInitialState();
    }
    return;
  }

  if (state.scene === "SHOP") {
    const now = performance.now();
    for (let i = 0; i < UPGRADES.length; i++) {
      const r = getShopCardRect(i);
      if (pointInRect(x, y, r)) {
        if (now - lastShopClickAt < 250) return;
        lastShopClickAt = now;
        const up = UPGRADES[i];
        const level = state.upgrades[up.id];
        const maxLevel = getUpgradeMaxLevel(up, state.isEndless);
        if (level < maxLevel) {
          const cost = up.costs[level];
          if (state.wallet >= cost) {
            state.wallet -= cost;
            state.upgrades[up.id] += 1;
            audio.playCoin();
          }
        }
        return;
      }
    }
    if (pointInRect(x, y, HITBOXES.shopNextDay)) {
      startDay(state.day + 1);
    }
    return;
  }

  if (state.scene === "ENDING") {
    if (pointInRect(x, y, HITBOXES.endingReplay)) {
      state = createInitialState();
    } else if (pointInRect(x, y, HITBOXES.endingEndless)) {
      state.isEndless = true;
      state.scene = "SHOP";
    }
    return;
  }

  // PLAY scene clicks
  if (pointInRect(x, y, HITBOXES.hudMute)) {
    state.muted = audio.toggleMute();
    return;
  }
  if (pointInRect(x, y, HITBOXES.hudPause)) {
    state.scene = "PAUSE";
    audio.stopSizzle();
    return;
  }

  // Bottom shelf tools
  if (pointInRect(x, y, HITBOXES.toolDough)) {
    if (!state.heldHotteok) state.selectedTool = "dough";
    return;
  }
  if (pointInRect(x, y, HITBOXES.toolSugar) || pointInRect(x, y, HITBOXES.counterSugar)) {
    if (!state.heldHotteok) state.selectedTool = "sugar";
    return;
  }
  if (state.unlockedMenus.seed && pointInRect(x, y, HITBOXES.counterSeed)) {
    if (!state.heldHotteok) state.selectedTool = "seed";
    return;
  }
  if (state.unlockedMenus.cheese && pointInRect(x, y, HITBOXES.counterCheese)) {
    if (!state.heldHotteok) state.selectedTool = "cheese";
    return;
  }
  if (pointInRect(x, y, HITBOXES.toolFlipper)) {
    if (!state.heldHotteok) state.selectedTool = "flipper";
    return;
  }
  if (pointInRect(x, y, HITBOXES.toolPresser)) {
    if (!state.heldHotteok) state.selectedTool = "presser";
    return;
  }
  if (pointInRect(x, y, HITBOXES.toolCup)) {
    if (!state.heldHotteok) state.selectedTool = "cup";
    return;
  }
  if (pointInRect(x, y, HITBOXES.toolWarmer)) {
    const cap = state.upgrades.warmer;
    if (cap > 0) {
      if (state.heldHotteok && state.warmerSlots.length < cap) {
        state.warmerSlots.push(state.heldHotteok);
        state.heldHotteok = null;
        state.selectedTool = "dough";
        audio.playFlip();
      } else if (!state.heldHotteok && state.warmerSlots.length > 0) {
        // Pick clicked slot if possible, otherwise first item
        const slotStep = cap <= 3 ? 46 : cap === 4 ? 35 : 28;
        const relIdx = Math.floor((x - (HITBOXES.toolWarmer.x + 6)) / slotStep);
        const pickIdx = relIdx >= 0 && relIdx < state.warmerSlots.length ? relIdx : 0;
        state.heldHotteok = state.warmerSlots.splice(pickIdx, 1)[0];
        state.selectedTool = "held_hotteok";
        audio.playFlip();
      } else if (state.heldHotteok && state.warmerSlots.length >= cap) {
        addEffect(state, "진열대가 가득 찼어요!", 1053, 585, "#ff9f80");
      }
    } else {
      addEffect(state, "상점에서 보온진열대 구매!", 1053, 585, "#ffd28a");
    }
    return;
  }
  if (pointInRect(x, y, HITBOXES.toolTrash)) {
    if (state.heldHotteok) {
      const penalty = MENUS[state.heldHotteok.menuId]?.cost || 100;
      state.wallet -= penalty;
      state.heldHotteok = null;
      state.selectedTool = "dough";
      audio.playPress();
      addEffect(state, `-${penalty}원 (폐기)`, 1188, 585, "#ff6b6b");
    } else {
      state.selectedTool = "trash";
    }
    return;
  }

  // Griddle slots
  const griddleLayout = getGriddleLayout(state);
  for (let i = 0; i < griddleLayout.length; i++) {
    const pos = griddleLayout[i];
    const dist = Math.hypot(x - pos.x, y - pos.y);
    if (dist <= pos.r + 12) {
      handleSlotClick(state, i, pos, audio);
      return;
    }
  }

  // Customers (serving)
  for (let i = 0; i < 3; i++) {
    const pos = CUSTOMER_SLOTS[i];
    const hit = { x: pos.x - 100, y: 120, w: 200, h: 290 };
    if (pointInRect(x, y, hit)) {
      if (state.heldHotteok) {
        serveCustomer(state, i, audio);
      } else if (state.customers[i]) {
        addEffect(state, "완성된 호떡을 집어주세요!", pos.x, pos.y - 40, "#ffd28a");
      }
      return;
    }
  }
});

window.addEventListener("keydown", (evt) => {
  if (evt.key === "Escape") {
    if (state.scene === "PLAY") {
      state.scene = "PAUSE";
      audio.stopSizzle();
    } else if (state.scene === "PAUSE") {
      state.scene = "PLAY";
      audio.startSizzle();
    }
  }
});

let lastTime = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state.scene === "PLAY") {
    state.timeLeft -= dt;
    updateCooking(state, dt, audio);
    updateCustomers(state, dt);

    for (let i = state.effects.length - 1; i >= 0; i--) {
      state.effects[i].life -= dt;
      if (state.effects[i].life <= 0) {
        state.effects.splice(i, 1);
      }
    }

    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      finishDay();
    }
  }

  renderGame(ctx, state, images);
  requestAnimationFrame(loop);
}

loadAllImages().then((loaded) => {
  images = loaded;
  requestAnimationFrame(loop);
});
