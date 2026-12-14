import { MENUS } from "./state.js";

export function getGriddleSlotCount(state) {
  return 2 + state.upgrades.griddle; // 2 -> 3 -> 4
}

export function getGriddleLayout(state) {
  const count = getGriddleSlotCount(state);
  if (count === 2) {
    return [
      { x: 545, y: 525, r: 64 },
      { x: 735, y: 525, r: 64 },
    ];
  }
  if (count === 3) {
    return [
      { x: 495, y: 525, r: 58 },
      { x: 640, y: 525, r: 58 },
      { x: 785, y: 525, r: 58 },
    ];
  }
  if (count === 4) {
    return [
      { x: 465, y: 525, r: 52 },
      { x: 582, y: 525, r: 52 },
      { x: 698, y: 525, r: 52 },
      { x: 815, y: 525, r: 52 },
    ];
  }
  if (count === 5) {
    return [
      { x: 448, y: 525, r: 45 },
      { x: 544, y: 525, r: 45 },
      { x: 640, y: 525, r: 45 },
      { x: 736, y: 525, r: 45 },
      { x: 832, y: 525, r: 45 },
    ];
  }
  return [
    { x: 432, y: 525, r: 39 },
    { x: 515, y: 525, r: 39 },
    { x: 598, y: 525, r: 39 },
    { x: 682, y: 525, r: 39 },
    { x: 765, y: 525, r: 39 },
    { x: 848, y: 525, r: 39 },
  ];
}

export function initGriddleSlots(state) {
  const count = getGriddleSlotCount(state);
  state.slots = Array.from({ length: count }, (_, id) => ({
    id,
    stage: "empty", // empty | needs_filling | cook1 | ready_press | cook2 | needs_seed | done | burnt
    menuId: null,
    progress: 0, // 0..120
    pressCursor: 0.5,
    pressDir: 1,
    judge: null, // perfect | good | miss
    burnWarned: false,
  }));
}

export function addEffect(state, text, x, y, color = "#ffd966", imageKey = null) {
  state.effects.push({
    text,
    x,
    y,
    color,
    imageKey,
    life: 1.0,
    maxLife: 1.0,
  });
}

export function updateCooking(state, dt, audio) {
  const burnerMult = 1 + state.upgrades.burner * 0.2;

  for (let i = 0; i < state.slots.length; i++) {
    const slot = state.slots[i];
    if (slot.stage === "empty" || slot.stage === "needs_filling" || slot.stage === "burnt") {
      continue;
    }

    const menu = MENUS[slot.menuId];
    const speed = 17 * (menu ? menu.cookSpeed : 1.0) * burnerMult;

    if (slot.stage === "cook1") {
      slot.progress += speed * dt;
      if (slot.progress >= 105 && !slot.burnWarned) {
        slot.burnWarned = true;
        audio.playBurnWarn();
      }
      if (slot.progress >= 120) {
        slot.stage = "burnt";
        slot.progress = 120;
      }
    } else if (slot.stage === "ready_press") {
      const cursorSpeed = slot.menuId === "cheese" ? 1.65 : 1.25;
      slot.pressCursor += slot.pressDir * cursorSpeed * dt;
      if (slot.pressCursor >= 1) {
        slot.pressCursor = 1;
        slot.pressDir = -1;
      } else if (slot.pressCursor <= 0) {
        slot.pressCursor = 0;
        slot.pressDir = 1;
      }
    } else if (slot.stage === "cook2") {
      slot.progress += speed * dt;
      if (slot.progress >= 100) {
        if (menu && menu.needsSeedTopping) {
          slot.stage = "needs_seed";
          slot.progress = 100;
        } else {
          slot.stage = "done";
          slot.progress = 100;
        }
      }
    } else if (slot.stage === "needs_seed" || slot.stage === "done") {
      // Slowly overcook toward 120 so player has plenty of time to add toppings & serve
      slot.progress += speed * 0.1 * dt;
      if (slot.progress >= 114 && !slot.burnWarned) {
        slot.burnWarned = true;
        audio.playBurnWarn();
      }
      if (slot.progress >= 120) {
        slot.stage = "burnt";
        slot.progress = 120;
      }
    }
  }
}

export function handleSlotClick(state, slotIndex, slotPos, audio) {
  const slot = state.slots[slotIndex];
  if (!slot) return;
  const tool = state.selectedTool;

  // Empty slot -> place dough
  if (slot.stage === "empty") {
    if (tool === "dough") {
      slot.stage = "needs_filling";
      slot.menuId = null;
      slot.progress = 0;
      slot.judge = null;
      slot.burnWarned = false;
      audio.playFlip();
    } else {
      addEffect(state, "반죽을 먼저 올리세요!", slotPos.x, slotPos.y - 48, "#ffd28a");
    }
    return;
  }

  // Needs filling -> sugar (honey/seed base) or cheese
  if (slot.stage === "needs_filling") {
    if (tool === "sugar") {
      slot.menuId = "honey";
      slot.stage = "cook1";
      slot.progress = 0;
      audio.playFlip();
    } else if (tool === "cheese") {
      if (!state.unlockedMenus.cheese) {
        addEffect(state, "Day 3에 해금!", slotPos.x, slotPos.y - 48, "#ff9f80");
        return;
      }
      slot.menuId = "cheese";
      slot.stage = "cook1";
      slot.progress = 0;
      audio.playFlip();
    } else {
      addEffect(state, "속재료를 넣으세요!", slotPos.x, slotPos.y - 48, "#ffd28a");
    }
    return;
  }

  // Cook 1 -> flip when >= 42%
  if (slot.stage === "cook1") {
    if (tool === "flipper") {
      if (slot.progress >= 40) {
        slot.stage = "ready_press";
        slot.progress = 50;
        slot.pressCursor = 0.1;
        slot.pressDir = 1;
        audio.playFlip();
      } else {
        addEffect(state, "아직 덜 익었어요!", slotPos.x, slotPos.y - 48, "#ffb36b");
      }
    } else {
      addEffect(state, "뒤집개로 뒤집으세요!", slotPos.x, slotPos.y - 48, "#ffd28a");
    }
    return;
  }

  // Ready press -> presser timing judge
  if (slot.stage === "ready_press") {
    if (tool === "presser") {
      const menu = MENUS[slot.menuId];
      const brassMult = state.upgrades.brassPress > 0 ? 1.25 : 1.0;
      const perfectHalf = (menu.perfectWidth * brassMult) / 2;
      const goodHalf = menu.goodWidth / 2;
      const dist = Math.abs(slot.pressCursor - 0.5);

      let judge = "miss";
      let imgKey = "judgeMiss";
      if (dist <= perfectHalf) {
        judge = "perfect";
        imgKey = "judgePerfect";
        state.perfectCount += 1;
      } else if (dist <= goodHalf) {
        judge = "good";
        imgKey = "judgeGood";
      } else {
        state.missedCount += 1;
      }

      slot.judge = judge;
      slot.stage = "cook2";
      slot.progress = 55;
      audio.playPress();
      audio.playJudge(judge);
      addEffect(state, "", slotPos.x, slotPos.y - 54, "#ffffff", imgKey);
    } else {
      addEffect(state, "누르개로 눌러주세요!", slotPos.x, slotPos.y - 48, "#ffd28a");
    }
    return;
  }

  // Needs seed topping
  if (slot.stage === "needs_seed") {
    if (tool === "seed") {
      slot.menuId = "seed";
      slot.stage = "done";
      slot.progress = 100;
      audio.playFlip();
      addEffect(state, "씨앗 토핑!", slotPos.x, slotPos.y - 48, "#a6f08c");
    } else {
      addEffect(state, "씨앗 토핑을 뿌리세요!", slotPos.x, slotPos.y - 48, "#a6f08c");
    }
    return;
  }

  // Done -> pick up with cup (or also allow seed topping onto honey if seed unlocked!)
  if (slot.stage === "done") {
    if (tool === "seed" && slot.menuId === "honey" && state.unlockedMenus.seed) {
      slot.menuId = "seed";
      slot.progress = 100;
      audio.playFlip();
      addEffect(state, "씨앗호떡 완성!", slotPos.x, slotPos.y - 48, "#a6f08c");
      return;
    }

    if (tool === "cup" || !state.heldHotteok) {
      if (state.heldHotteok) {
        addEffect(state, "이미 호떡을 들고 있어요!", slotPos.x, slotPos.y - 48, "#ff9f80");
        return;
      }
      const packaged = tool === "cup";
      state.heldHotteok = {
        menuId: slot.menuId,
        judge: slot.judge || "good",
        packaged,
      };
      state.selectedTool = "held_hotteok";
      slot.stage = "empty";
      slot.menuId = null;
      slot.progress = 0;
      slot.judge = null;
      slot.burnWarned = false;
      audio.playFlip();
      if (packaged) {
        addEffect(state, "종이컵 포장!", slotPos.x, slotPos.y - 48, "#ffe680");
      }
    }
    return;
  }

  // Burnt -> discard with trash (deducts ingredient cost)
  if (slot.stage === "burnt") {
    if (tool === "trash" || tool === "flipper") {
      const penalty = slot.menuId && MENUS[slot.menuId] ? MENUS[slot.menuId].cost : 100;
      state.wallet -= penalty;
      slot.stage = "empty";
      slot.menuId = null;
      slot.progress = 0;
      slot.judge = null;
      slot.burnWarned = false;
      audio.playPress();
      addEffect(state, `-${penalty}원 (폐기)`, slotPos.x, slotPos.y - 48, "#ff6b6b");
    } else {
      addEffect(state, "탄 호떡! 휴지통으로 버리세요", slotPos.x, slotPos.y - 48, "#ff7878");
    }
  }
}
