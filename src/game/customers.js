import { CUSTOMER_TYPES, getDayConfig, MENUS } from "./state.js";
import { addEffect } from "./cooking.js";

export const CUSTOMER_SLOTS = [
  { x: 375, y: 315, bubbleX: 375, bubbleY: 145, barY: 406 },
  { x: 639, y: 315, bubbleX: 639, bubbleY: 145, barY: 406 },
  { x: 906, y: 315, bubbleX: 906, bubbleY: 145, barY: 406 },
];

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function spawnCustomer(state) {
  const emptyIndices = [];
  for (let i = 0; i < 3; i++) {
    if (!state.customers[i]) emptyIndices.push(i);
  }
  if (emptyIndices.length === 0) return;

  const dayCfg = getDayConfig(state.day, state.isEndless);
  const slotIdx = pickRandom(emptyIndices);
  const typeId = pickRandom(dayCfg.allowedCustomers);
  const typeDef = CUSTOMER_TYPES[typeId];

  const pool = typeDef.prefers.filter(
    (m) => dayCfg.allowedMenus.includes(m) && state.unlockedMenus[m]
  );
  const fallbackPool = dayCfg.allowedMenus.filter((m) => state.unlockedMenus[m]);
  const menuPool = pool.length > 0 ? pool : fallbackPool;

  // Build orderItems (total qty strictly <= 3)
  const orderItems = [];
  if (state.isEndless && menuPool.length >= 2 && Math.random() < 0.72) {
    // Multi-type order in Endless Mode (total 2 or 3, never 4+)
    const totalTarget = Math.random() < 0.45 ? 3 : 2;
    const shuffled = [...menuPool].sort(() => Math.random() - 0.5);
    let remaining = totalTarget;
    for (let k = 0; k < shuffled.length && remaining > 0; k++) {
      const mId = shuffled[k];
      const maxForThis = k === shuffled.length - 1 ? remaining : 1 + Math.floor(Math.random() * remaining);
      const q = Math.min(remaining, Math.max(1, maxForThis));
      orderItems.push({ menuId: mId, qtyNeeded: q, qtyServed: 0 });
      remaining -= q;
    }
  } else {
    const qty = Math.random() < 0.35 && dayCfg.maxOrderQty > 1 ? 2 : 1;
    orderItems.push({ menuId: pickRandom(menuPool), qtyNeeded: qty, qtyServed: 0 });
  }

  const totalQty = orderItems.reduce((sum, it) => sum + it.qtyNeeded, 0);
  const extraPatience = (totalQty - 1) * 5;

  state.customers[slotIdx] = {
    slotIdx,
    typeId,
    orderItems,
    maxPatience: typeDef.patience + extraPatience,
    patience: typeDef.patience + extraPatience,
    emotion: "wait", // wait | happy | angry
    leaveTimer: 0,
    spawnedAt: state.timeLeft,
  };
}

export function updateCustomers(state, dt) {
  const dayCfg = getDayConfig(state.day, state.isEndless);
  const isPeak = (state.day === 3 || state.isEndless) && state.timeLeft <= 35;
  const spawnRate = isPeak ? dayCfg.spawnInterval / dayCfg.peakMultiplier : dayCfg.spawnInterval;

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnCustomer(state);
    state.spawnTimer = spawnRate * (0.85 + Math.random() * 0.3);
  }

  for (let i = 0; i < 3; i++) {
    const c = state.customers[i];
    if (!c) continue;

    if (c.emotion === "happy") {
      c.leaveTimer -= dt;
      if (c.leaveTimer <= 0) {
        state.customers[i] = null;
      }
      continue;
    }

    c.patience -= dt;
    const ratio = c.patience / c.maxPatience;
    if (ratio <= 0.35) {
      c.emotion = "angry";
    } else {
      c.emotion = "wait";
    }

    if (c.patience <= 0) {
      const pos = CUSTOMER_SLOTS[i];
      addEffect(state, "손님이 떠났어요...", pos.x, pos.y - 40, "#ff7676");
      state.customers[i] = null;
    }
  }
}

export function serveCustomer(state, slotIdx, audio) {
  const c = state.customers[slotIdx];
  if (!c || c.emotion === "happy") return false;
  if (!state.heldHotteok) return false;

  const pos = CUSTOMER_SLOTS[slotIdx];
  const matchItem = c.orderItems.find(
    (it) => it.menuId === state.heldHotteok.menuId && it.qtyServed < it.qtyNeeded
  );
  if (!matchItem) {
    const neededNames = c.orderItems
      .filter((it) => it.qtyServed < it.qtyNeeded)
      .map((it) => MENUS[it.menuId].name)
      .join(", ");
    addEffect(state, `${neededNames} 주문이에요!`, pos.x, pos.y - 50, "#ff8b8b");
    return false;
  }

  const menu = MENUS[state.heldHotteok.menuId];
  let earned = menu.price;

  if (state.heldHotteok.judge === "perfect") {
    earned = Math.round(earned * 1.2);
  } else if (state.heldHotteok.judge === "miss") {
    earned = Math.round(earned * 0.5);
  }

  // Paper cup packaging bonus (+20%)
  const isPackaged = Boolean(state.heldHotteok.packaged);
  if (isPackaged) {
    earned = Math.round(earned * 1.2);
  }

  // Worker fast-serve tip (patience > 55%)
  if (c.typeId === "worker" && c.patience / c.maxPatience > 0.55) {
    earned = Math.round(earned * 1.5);
  }

  state.daySales += earned;
  state.totalSales += earned;
  state.wallet += earned;
  state.servedCount += 1;

  state.heldHotteok = null;
  state.selectedTool = "dough";
  matchItem.qtyServed += 1;

  audio.playCoin();
  const label = isPackaged ? `+${earned.toLocaleString()}원 (종이컵+20%)` : `+${earned.toLocaleString()}원`;
  addEffect(state, label, pos.x, pos.y - 60, "#ffe46b");

  const allServed = c.orderItems.every((it) => it.qtyServed >= it.qtyNeeded);
  if (allServed) {
    c.emotion = "happy";
    c.leaveTimer = 0.9;

    // Grandma recovers other waiting customers' patience slightly
    if (c.typeId === "grandma") {
      for (let i = 0; i < 3; i++) {
        const other = state.customers[i];
        if (other && i !== slotIdx && other.emotion !== "happy") {
          other.patience = Math.min(other.maxPatience, other.patience + 4.5);
        }
      }
      addEffect(state, "인내심 회복!", pos.x, pos.y - 95, "#ffb3d1");
    }
  }

  return true;
}
