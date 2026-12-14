import { CANVAS_W, CANVAS_H, getDayConfig, getUpgradeMaxLevel, MENUS, UPGRADES, CUSTOMER_TYPES } from "./state.js";
import { CUSTOMER_SLOTS } from "./customers.js";
import { getGriddleLayout } from "./cooking.js";

// Hitbox definitions in 1280x720 coordinate space
export const HITBOXES = {
  // Title
  titleStart: { x: 380, y: 495, w: 230, h: 105 },
  titleTutorial: { x: 670, y: 495, w: 230, h: 105 },
  tutorialClose: { x: 540, y: 555, w: 200, h: 52 },

  // HUD
  hudMute: { x: 1152, y: 14, w: 48, h: 44 },
  hudPause: { x: 1210, y: 14, w: 48, h: 44 },

  // Bottom shelf tools (centered on exact label/bowl positions in 배경 이미지.png)
  toolDough: { x: 50, y: 614, w: 84, h: 98 },
  toolSugar: { x: 138, y: 614, w: 84, h: 98 },
  toolFlipper: { x: 221, y: 614, w: 84, h: 98 },
  toolPresser: { x: 304, y: 614, w: 84, h: 98 },

  toolCup: { x: 892, y: 614, w: 84, h: 98 },
  toolWarmer: { x: 980, y: 614, w: 148, h: 98 },
  toolTrash: { x: 1138, y: 614, w: 100, h: 98 },

  // Countertop extra ingredient bowls (left wooden counter)
  counterSugar: { x: 80, y: 475, w: 92, h: 92 },
  counterSeed: { x: 185, y: 475, w: 92, h: 92 },
  counterCheese: { x: 290, y: 475, w: 92, h: 92 },

  // Pause overlay
  pauseResume: { x: 490, y: 310, w: 300, h: 64 },
  pauseTitle: { x: 490, y: 395, w: 300, h: 64 },

  // Shop next day button
  shopNextDay: { x: 490, y: 625, w: 300, h: 64 },

  // Ending buttons
  endingReplay: { x: 320, y: 610, w: 290, h: 64 },
  endingEndless: { x: 670, y: 610, w: 290, h: 64 },
};

export function getShopCardRect(index) {
  const startX = 120;
  const gap = 22;
  const w = 244;
  return { x: startX + index * (w + gap), y: 270, w, h: 315 };
}

export function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function drawRoundedRect(ctx, x, y, w, h, r, fill, stroke = null, lineWidth = 2) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function drawTextShadow(ctx, text, x, y, font, color, align = "center", shadow = "rgba(0,0,0,0.75)") {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = shadow;
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function renderGame(ctx, state, images) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  if (state.scene === "TITLE") {
    renderTitle(ctx, state, images);
    return;
  }

  if (state.scene === "SHOP") {
    renderShop(ctx, state, images);
    return;
  }

  if (state.scene === "ENDING") {
    renderEnding(ctx, state, images);
    return;
  }

  // PLAY or PAUSE
  renderPlay(ctx, state, images);
  if (state.scene === "PAUSE") {
    renderPauseOverlay(ctx);
  }
}

function renderTitle(ctx, state, images) {
  if (images.bg) {
    ctx.drawImage(images.bg, 0, 0, CANVAS_W, CANVAS_H);
  }
  ctx.fillStyle = "rgba(10, 12, 22, 0.55)";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  if (images.logo) {
    ctx.drawImage(images.logo, 365, 110, 550, 309);
  }
  if (images.btnStart) {
    ctx.drawImage(images.btnStart, HITBOXES.titleStart.x, HITBOXES.titleStart.y, HITBOXES.titleStart.w, HITBOXES.titleStart.h);
  }
  if (images.btnTutorial) {
    ctx.drawImage(images.btnTutorial, HITBOXES.titleTutorial.x, HITBOXES.titleTutorial.y, HITBOXES.titleTutorial.w, HITBOXES.titleTutorial.h);
  }

  drawTextShadow(ctx, "총 3일 영업 · 겨울밤 포장마차 쿠킹 타이쿤", CANVAS_W / 2, 445, "bold 20px sans-serif", "#ffe6b3");

  if (state.showTutorial) {
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    drawRoundedRect(ctx, 220, 95, 840, 540, 18, "#231a16", "#f2b84b", 4);
    drawTextShadow(ctx, "조작법 안내 (HOW TO PLAY)", CANVAS_W / 2, 148, "bold 30px sans-serif", "#ffd97d");

    const lines = [
      "1. [반죽]을 선택한 뒤 빈 철판을 클릭해 반죽을 올리세요.",
      "2. [속재료](설탕 / 해금 시 치즈)를 클릭해 속을 채우면 1차 굽기가 시작됩니다.",
      "3. 게이지가 절반(노란선)에 도달하면 [뒤집개]로 뒤집으세요.",
      "4. [누르개]를 선택해 타이밍 바 중앙(초록 구간)에 맞춰 눌러주세요! (Perfect +20% 팁)",
      "5. 완성된 호떡을 [종이컵]으로 집어 서빙하면 포장 보너스(+20%)를 받습니다!",
      "6. 너무 오래 두면 타버리니 주의하세요! 탄 호떡은 [휴지통]으로 버립니다.",
    ];

    lines.forEach((line, idx) => {
      drawTextShadow(ctx, line, 270, 220 + idx * 52, "18px sans-serif", "#fff3dc", "left");
    });

    drawRoundedRect(ctx, HITBOXES.tutorialClose.x, HITBOXES.tutorialClose.y, HITBOXES.tutorialClose.w, HITBOXES.tutorialClose.h, 12, "#d97b29", "#ffe099", 2);
    drawTextShadow(ctx, "닫기", CANVAS_W / 2, HITBOXES.tutorialClose.y + 26, "bold 22px sans-serif", "#ffffff");
  }
}

function renderPlay(ctx, state, images) {
  // 1. Background
  if (images.bg) {
    ctx.drawImage(images.bg, 0, 0, CANVAS_W, CANVAS_H);
  }

  // 2. Customers in 3 windows (clipped above counter y=410)
  for (let i = 0; i < 3; i++) {
    const c = state.customers[i];
    if (!c) continue;
    const pos = CUSTOMER_SLOTS[i];
    const typeDef = CUSTOMER_TYPES[c.typeId];
    const spriteKey = typeDef.sprites[c.emotion] || typeDef.sprites.wait;
    const sprite = images[spriteKey];

    ctx.save();
    ctx.beginPath();
    ctx.rect(pos.x - 105, 195, 210, 212);
    ctx.clip();
    if (sprite) {
      ctx.drawImage(sprite, pos.x - 102, pos.y - 105, 204, 204);
    }
    ctx.restore();

    // Angry/sweat icon close to character's head
    if (c.emotion === "angry") {
      const icon = c.patience / c.maxPatience < 0.18 ? images.iconAngry : images.iconSweat;
      if (icon) {
        ctx.drawImage(icon, pos.x + 32, pos.y - 72, 30, 30);
      }
    }

    // Order bubble (supports 1~3 different menu items)
    if (c.emotion !== "happy") {
      const activeItems = c.orderItems.filter((it) => it.qtyServed < it.qtyNeeded);
      const itemW = 86;
      const bubbleW = Math.max(120, activeItems.length * itemW + 20);
      const bx = pos.bubbleX - bubbleW / 2;
      drawRoundedRect(ctx, bx, pos.bubbleY - 34, bubbleW, 66, 14, "rgba(255, 249, 235, 0.96)", "#6e4726", 3);

      activeItems.forEach((it, idx) => {
        const menu = MENUS[it.menuId];
        const menuImg = images[menu.spriteKey];
        const ix = bx + 14 + idx * itemW;
        if (menuImg) {
          ctx.drawImage(menuImg, ix, pos.bubbleY - 24, 44, 44);
        }
        const remain = it.qtyNeeded - it.qtyServed;
        drawTextShadow(ctx, `x${remain}`, ix + 58, pos.bubbleY - 2, "bold 20px sans-serif", "#4a2810", "center", "rgba(255,255,255,0)");
      });

      // Patience bar
      const ratio = Math.max(0, c.patience / c.maxPatience);
      drawRoundedRect(ctx, pos.x - 66, pos.barY, 132, 12, 6, "rgba(20, 15, 12, 0.85)", "#4d3623", 2);
      const barColor = ratio > 0.5 ? "#57d968" : ratio > 0.25 ? "#f5c242" : "#ff5252";
      if (ratio > 0) {
        drawRoundedRect(ctx, pos.x - 64, pos.barY + 2, 128 * ratio, 8, 4, barColor);
      }
      if (images.iconHp) {
        ctx.drawImage(images.iconHp, pos.x - 86, pos.barY - 6, 24, 24);
      }
    }
  }

  // 3. Countertop unlocked ingredient bowls
  renderCounterBowls(ctx, state, images);

  // 4. Griddle & Slots
  renderGriddle(ctx, state, images);

  // 5. Bottom Shelf highlights & overlays (cover trash watermark, show warmer item)
  renderBottomShelf(ctx, state, images);

  // 6. Floating Effects
  for (const fx of state.effects) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, fx.life / fx.maxLife);
    const yOffset = (1 - fx.life / fx.maxLife) * 28;
    if (fx.imageKey && images[fx.imageKey]) {
      const img = images[fx.imageKey];
      const aspect = img.width / img.height;
      const h = 38;
      const w = h * aspect;
      ctx.drawImage(img, fx.x - w / 2, fx.y - yOffset - h / 2, w, h);
    }
    if (fx.text) {
      drawTextShadow(ctx, fx.text, fx.x, fx.y - yOffset, "bold 19px sans-serif", fx.color);
    }
    ctx.restore();
  }

  // 7. Top HUD
  renderHUD(ctx, state, images);

  // 8. Cursor follower (held tool / hotteok)
  renderCursorFollower(ctx, state, images);
}

function renderCounterBowls(ctx, state, images) {
  const bowls = [
    { id: "sugar", rect: HITBOXES.counterSugar, img: images.bowlSugar, label: "설탕속", unlocked: true },
    { id: "seed", rect: HITBOXES.counterSeed, img: images.bowlSeed, label: "씨앗토핑", unlocked: state.unlockedMenus.seed },
    { id: "cheese", rect: HITBOXES.counterCheese, img: images.cheeseDone, label: "치즈속", unlocked: state.unlockedMenus.cheese },
  ];

  for (const b of bowls) {
    if (!b.unlocked) continue;
    const active = state.selectedTool === b.id;
    drawRoundedRect(
      ctx,
      b.rect.x,
      b.rect.y,
      b.rect.w,
      b.rect.h,
      12,
      active ? "rgba(255, 215, 100, 0.28)" : "rgba(24, 18, 14, 0.65)",
      active ? "#ffd859" : "rgba(255, 220, 160, 0.4)",
      active ? 3 : 2
    );
    if (b.img) {
      ctx.drawImage(b.img, b.rect.x + 14, b.rect.y + 8, 64, 64);
    }
    drawTextShadow(ctx, b.label, b.rect.x + b.rect.w / 2, b.rect.y + 80, "bold 13px sans-serif", "#fff2d6");
  }
}

function renderGriddle(ctx, state, images) {
  const layout = getGriddleLayout(state);

  // Always draw clean cast-iron griddle plate sized to current slot count (2 -> 6)
  const plateRects = {
    2: { x: 440, y: 445, w: 400, h: 160 },
    3: { x: 408, y: 448, w: 464, h: 154 },
    4: { x: 390, y: 452, w: 500, h: 148 },
    5: { x: 386, y: 456, w: 508, h: 142 },
    6: { x: 386, y: 460, w: 508, h: 136 },
  };
  const plate = plateRects[layout.length] || plateRects[2];
  drawRoundedRect(ctx, plate.x, plate.y, plate.w, plate.h, 14, "#363b42", "#1e2226", 4);
  for (const pos of layout) {
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, pos.r - 4, 0, Math.PI * 2);
    ctx.fillStyle = "#24282e";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#4d545e";
    ctx.stroke();
  }

  for (let i = 0; i < state.slots.length; i++) {
    const slot = state.slots[i];
    const pos = layout[i];
    if (slot.stage === "empty") continue;

    // Pick sprite
    let img = images.dough;
    let hint = "";
    let hintColor = "#ffe299";

    if (slot.stage === "needs_filling") {
      img = images.dough;
      hint = "속재료!";
    } else if (slot.stage === "cook1") {
      img = images.cook1;
      if (slot.progress >= 40) {
        hint = "뒤집기!";
        hintColor = "#9effa8";
      }
    } else if (slot.stage === "ready_press") {
      img = images.flip;
      hint = "누르개!";
      hintColor = "#7ef2ff";
    } else if (slot.stage === "cook2") {
      img = images.press;
    } else if (slot.stage === "needs_seed") {
      img = images.honeyDone;
      hint = "씨앗!";
      hintColor = "#b4ff9f";
    } else if (slot.stage === "done") {
      const menu = MENUS[slot.menuId];
      img = images[menu.spriteKey];
      hint = "완성!";
      hintColor = "#ffe86b";
    } else if (slot.stage === "burnt") {
      img = images.burnt;
      hint = "폐기!";
      hintColor = "#ff7878";
    }

    const size = pos.r * 1.65;
    if (img) {
      ctx.drawImage(img, pos.x - size / 2, pos.y - size / 2 - 4, size, size);
    }

    // Progress bar (for cook1, cook2, needs_seed, done)
    if (slot.stage === "cook1" || slot.stage === "cook2" || slot.stage === "needs_seed" || slot.stage === "done") {
      const barW = 90;
      const barX = pos.x - barW / 2;
      const barY = pos.y + pos.r - 12;
      drawRoundedRect(ctx, barX, barY, barW, 10, 5, "rgba(0,0,0,0.8)", "#59412b", 1.5);

      let fillRatio = Math.min(1, slot.progress / 100);
      let fillColor = "#f5b642";
      if (slot.stage === "needs_seed" || slot.stage === "done") {
        // Countdown bar from 100% -> 0% as progress goes 100 -> 120
        fillRatio = Math.max(0, 1 - (slot.progress - 100) / 20);
        fillColor = fillRatio > 0.5 ? "#5be376" : fillRatio > 0.25 ? "#f5b642" : "#ff4d4d";
      } else if (slot.stage === "cook1" && slot.progress >= 40) {
        fillColor = "#7fe876";
      }

      if (fillRatio > 0) {
        drawRoundedRect(ctx, barX + 1.5, barY + 1.5, (barW - 3) * fillRatio, 7, 3, fillColor);
      }

      // Flip marker at 45%
      if (slot.stage === "cook1") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(barX + barW * 0.45, barY - 1, 2, 12);
      }
    }

    // Timing bar for ready_press
    if (slot.stage === "ready_press") {
      const menu = MENUS[slot.menuId];
      const brassMult = state.upgrades.brassPress > 0 ? 1.25 : 1.0;
      const pW = menu.perfectWidth * brassMult;
      const gW = menu.goodWidth;

      const barW = 104;
      const barX = pos.x - barW / 2;
      const barY = pos.y + pos.r - 16;

      drawRoundedRect(ctx, barX, barY, barW, 14, 6, "#241812", "#ffe099", 2);
      // Good zone
      ctx.fillStyle = "#5cb85c";
      ctx.fillRect(barX + barW * (0.5 - gW / 2), barY + 2, barW * gW, 10);
      // Perfect zone
      ctx.fillStyle = "#ffd84d";
      ctx.fillRect(barX + barW * (0.5 - pW / 2), barY + 2, barW * pW, 10);
      // Moving cursor
      const cx = barX + barW * slot.pressCursor;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 2, barY - 3, 4, 20);
    }

    if (hint) {
      drawRoundedRect(ctx, pos.x - 36, pos.y - pos.r - 18, 72, 22, 8, "rgba(18, 14, 12, 0.85)", hintColor, 1.5);
      drawTextShadow(ctx, hint, pos.x, pos.y - pos.r - 7, "bold 12px sans-serif", hintColor);
    }
  }
}

function renderBottomShelf(ctx, state, images) {
  // Draw warmer items if upgraded (up to 5 slots side-by-side)
  const cap = state.upgrades.warmer;
  if (cap > 0) {
    const baseX = HITBOXES.toolWarmer.x + 6;
    const slotW = cap <= 3 ? 44 : cap === 4 ? 33 : 26;
    const gap = 2;
    const iconPad = 2;
    for (let i = 0; i < cap; i++) {
      const sx = baseX + i * (slotW + gap);
      const item = state.warmerSlots[i];
      drawRoundedRect(ctx, sx, 632, slotW, 48, 6, "rgba(20, 15, 10, 0.45)", "rgba(255, 220, 130, 0.5)", 1.5);
      if (item) {
        const m = MENUS[item.menuId];
        const img = images[m.spriteKey];
        if (img) {
          const iconSize = slotW - iconPad * 2;
          ctx.drawImage(img, sx + iconPad, 632 + (48 - iconSize) / 2, iconSize, iconSize);
        }
      }
    }
    drawTextShadow(
      ctx,
      `보온 (${state.warmerSlots.length}/${cap})`,
      HITBOXES.toolWarmer.x + HITBOXES.toolWarmer.w / 2,
      622,
      "bold 12px sans-serif",
      state.warmerSlots.length > 0 ? "#ffe680" : "#a6f08c"
    );
  }

  const toolBoxes = [
    { id: "dough", rect: HITBOXES.toolDough },
    { id: "sugar", rect: HITBOXES.toolSugar },
    { id: "flipper", rect: HITBOXES.toolFlipper },
    { id: "presser", rect: HITBOXES.toolPresser },
    { id: "cup", rect: HITBOXES.toolCup },
    { id: "warmer", rect: HITBOXES.toolWarmer },
    { id: "trash", rect: HITBOXES.toolTrash },
  ];

  for (const t of toolBoxes) {
    if (state.selectedTool === t.id) {
      drawRoundedRect(ctx, t.rect.x, t.rect.y, t.rect.w, t.rect.h, 10, "rgba(255, 224, 102, 0.22)", "#ffe066", 3);
    }
  }
}

function renderHUD(ctx, state, images) {
  const dayCfg = getDayConfig(state.day, state.isEndless);
  drawRoundedRect(ctx, 16, 10, 1248, 52, 12, "rgba(20, 14, 10, 0.82)", "rgba(255, 200, 110, 0.45)", 2);

  // Day & Time
  const mins = Math.floor(state.timeLeft / 60);
  const secs = Math.ceil(state.timeLeft % 60) % 60;
  const timeStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const dayLabel = state.isEndless ? `무한 DAY ${state.day}` : `DAY ${state.day} / 3`;
  drawTextShadow(ctx, dayLabel, 96, 36, "bold 19px sans-serif", state.isEndless ? "#8dff9a" : "#ffd670");
  drawTextShadow(ctx, `⏱ ${timeStr}`, 225, 36, "bold 20px sans-serif", state.timeLeft <= 15 ? "#ff7676" : "#ffffff");

  // Sales Goal bar
  const goalRatio = Math.min(1, state.daySales / dayCfg.goal);
  drawRoundedRect(ctx, 320, 20, 340, 32, 8, "rgba(0,0,0,0.65)", "#7d5b38", 2);
  if (goalRatio > 0) {
    drawRoundedRect(ctx, 322, 22, 336 * goalRatio, 28, 6, goalRatio >= 1 ? "#5cd66c" : "#f0a535");
  }
  drawTextShadow(
    ctx,
    `오늘 매출 ${state.daySales.toLocaleString()} / ${dayCfg.goal.toLocaleString()}원`,
    490,
    36,
    "bold 16px sans-serif",
    "#ffffff"
  );

  // Wallet
  if (images.coinBag) {
    ctx.drawImage(images.coinBag, 710, 16, 40, 40);
  }
  drawTextShadow(ctx, `보유 ${state.wallet.toLocaleString()}원`, 835, 36, "bold 18px sans-serif", "#ffe46b");

  // Peak time badge on Day 3
  if (state.day === 3 && state.timeLeft <= 35) {
    drawRoundedRect(ctx, 960, 18, 160, 36, 10, "#b82525", "#ffd2d2", 2);
    drawTextShadow(ctx, "🔥 피크타임 x1.5", 1040, 36, "bold 15px sans-serif", "#ffffff");
  }

  // Mute & Pause buttons
  const muteImg = state.muted ? images.iconMute : images.iconSound;
  drawRoundedRect(ctx, HITBOXES.hudMute.x, HITBOXES.hudMute.y, HITBOXES.hudMute.w, HITBOXES.hudMute.h, 8, "rgba(255,255,255,0.1)", "#b89b72", 1.5);
  if (muteImg) {
    ctx.drawImage(muteImg, HITBOXES.hudMute.x + 8, HITBOXES.hudMute.y + 6, 32, 32);
  }

  drawRoundedRect(ctx, HITBOXES.hudPause.x, HITBOXES.hudPause.y, HITBOXES.hudPause.w, HITBOXES.hudPause.h, 8, "rgba(255,255,255,0.1)", "#b89b72", 1.5);
  drawTextShadow(ctx, "||", HITBOXES.hudPause.x + 24, HITBOXES.hudPause.y + 22, "bold 20px sans-serif", "#fff2d6");
}

function renderCursorFollower(ctx, state, images) {
  const { x, y } = state.mouse;
  if (x <= 0 || y <= 0) return;

  if (state.heldHotteok) {
    const m = MENUS[state.heldHotteok.menuId];
    const icon = state.heldHotteok.packaged ? images.cupHotteok : images[m.spriteKey];
    if (icon) {
      ctx.drawImage(icon, x + 10, y + 10, 46, 46);
    }
    const label = state.heldHotteok.packaged ? `${m.name} (+20%)` : m.name;
    const badgeW = state.heldHotteok.packaged ? 114 : 78;
    drawRoundedRect(ctx, x + 6, y + 54, badgeW, 22, 6, "rgba(0,0,0,0.85)", state.heldHotteok.packaged ? "#8dff9a" : "#ffe066", 1);
    drawTextShadow(ctx, label, x + 6 + badgeW / 2, y + 65, "bold 12px sans-serif", state.heldHotteok.packaged ? "#8dff9a" : "#ffe066");
    return;
  }

  const toolIcons = {
    dough: images.dough,
    sugar: images.bowlSugar,
    cheese: images.cheeseDone,
    seed: images.bowlSeed,
    flipper: images.toolFlipper,
    presser: images.toolPresser,
    cup: images.cupEmpty,
    trash: images.trash,
  };
  const icon = toolIcons[state.selectedTool];
  if (icon) {
    ctx.drawImage(icon, x + 12, y + 12, 40, 40);
  }
}

function renderPauseOverlay(ctx) {
  ctx.fillStyle = "rgba(0,0,0,0.68)";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawRoundedRect(ctx, 410, 190, 460, 320, 18, "#231a16", "#f2b84b", 4);
  drawTextShadow(ctx, "일시 정지", CANVAS_W / 2, 248, "bold 32px sans-serif", "#ffd97d");

  drawRoundedRect(ctx, HITBOXES.pauseResume.x, HITBOXES.pauseResume.y, HITBOXES.pauseResume.w, HITBOXES.pauseResume.h, 12, "#3a8f4e", "#b8ffbe", 2);
  drawTextShadow(ctx, "계속 영업하기", CANVAS_W / 2, HITBOXES.pauseResume.y + 32, "bold 22px sans-serif", "#ffffff");

  drawRoundedRect(ctx, HITBOXES.pauseTitle.x, HITBOXES.pauseTitle.y, HITBOXES.pauseTitle.w, HITBOXES.pauseTitle.h, 12, "#8f3a3a", "#ffb8b8", 2);
  drawTextShadow(ctx, "타이틀로 돌아가기", CANVAS_W / 2, HITBOXES.pauseTitle.y + 32, "bold 22px sans-serif", "#ffffff");
}

function renderShop(ctx, state, images) {
  if (images.bg) {
    ctx.drawImage(images.bg, 0, 0, CANVAS_W, CANVAS_H);
  }
  ctx.fillStyle = "rgba(12, 14, 24, 0.86)";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const dayCfg = getDayConfig(state.day, state.isEndless);
  const passed = state.daySales >= dayCfg.goal;

  drawTextShadow(
    ctx,
    `DAY ${state.day} 정산 & 포장마차 상점`,
    CANVAS_W / 2,
    56,
    "bold 32px sans-serif",
    "#ffd97d"
  );

  // Summary banner
  drawRoundedRect(ctx, 120, 96, 1040, 130, 14, "#241c18", passed ? "#5cd66c" : "#f0a535", 3);
  drawTextShadow(
    ctx,
    passed ? "🎉 목표 매출 달성! 영업 성공!" : "🌙 영업 종료 (내일 더 힘내요!)",
    360,
    136,
    "bold 24px sans-serif",
    passed ? "#8dff9a" : "#ffd080"
  );
  drawTextShadow(
    ctx,
    `오늘 매출: ${state.daySales.toLocaleString()}원 / 목표 ${dayCfg.goal.toLocaleString()}원   |   서빙 ${state.servedCount}건   |   Perfect ${state.perfectCount}회`,
    450,
    185,
    "18px sans-serif",
    "#fff2d6"
  );

  // Unlock notice
  if (state.day === 1) {
    drawTextShadow(ctx, "✨ 신메뉴 [부산 씨앗호떡] 해금 완료!", 960, 136, "bold 18px sans-serif", "#a6f08c");
  } else if (state.day === 2) {
    drawTextShadow(ctx, "✨ 신메뉴 [모짜렐라 치즈호떡] 해금 완료!", 950, 136, "bold 18px sans-serif", "#ffdf80");
  }

  if (images.coinBag) {
    ctx.drawImage(images.coinBag, 850, 162, 42, 42);
  }
  drawTextShadow(ctx, `보유 코인: ${state.wallet.toLocaleString()}원`, 995, 185, "bold 20px sans-serif", "#ffe46b");

  // 4 Upgrade cards
  UPGRADES.forEach((up, idx) => {
    const r = getShopCardRect(idx);
    const level = state.upgrades[up.id];
    const maxLevel = getUpgradeMaxLevel(up, state.isEndless);
    const maxed = level >= maxLevel;
    const cost = maxed ? 0 : up.costs[level];
    const canBuy = !maxed && state.wallet >= cost;

    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 14, "#1e2736", maxed ? "#5cd66c" : canBuy ? "#ffd859" : "#4d596e", 3);

    const icon = images[up.iconKey];
    if (icon) {
      ctx.drawImage(icon, r.x + 56, r.y + 18, 132, 132);
    }

    drawTextShadow(ctx, `${up.name} (Lv.${level}/${maxLevel})`, r.x + r.w / 2, r.y + 174, "bold 18px sans-serif", "#ffffff");
    drawTextShadow(ctx, up.desc, r.x + r.w / 2, r.y + 206, "13px sans-serif", "#cbd5e1");

    const btnFill = maxed ? "#3b5941" : canBuy ? "#d9822b" : "#3a4252";
    drawRoundedRect(ctx, r.x + 22, r.y + 245, r.w - 44, 48, 10, btnFill, "#ffffff44", 1.5);
    const btnText = maxed ? "업그레이드 완료" : `${cost.toLocaleString()}원 구매`;
    drawTextShadow(ctx, btnText, r.x + r.w / 2, r.y + 269, "bold 17px sans-serif", maxed ? "#a7f3b5" : canBuy ? "#ffffff" : "#94a3b8");
  });

  // Next day button
  drawRoundedRect(ctx, HITBOXES.shopNextDay.x, HITBOXES.shopNextDay.y, HITBOXES.shopNextDay.w, HITBOXES.shopNextDay.h, 14, "#d97b29", "#ffe099", 3);
  drawTextShadow(ctx, `DAY ${state.day + 1} 영업 시작 →`, CANVAS_W / 2, HITBOXES.shopNextDay.y + 32, "bold 24px sans-serif", "#ffffff");
}

function renderEnding(ctx, state, images) {
  if (images.bg) {
    ctx.drawImage(images.bg, 0, 0, CANVAS_W, CANVAS_H);
  }
  ctx.fillStyle = "rgba(10, 12, 22, 0.88)";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  let rankKey = "rankB";
  let rankTitle = "B RANK · 노력 사장";
  if (state.totalSales >= 22000) {
    rankKey = "rankS";
    rankTitle = "S RANK · 특급 호떡 사장";
  } else if (state.totalSales >= 14000) {
    rankKey = "rankA";
    rankTitle = "A RANK · 우수 호떡 사장";
  }

  drawTextShadow(ctx, "3일간의 겨울밤 포장마차 영업 완료!", CANVAS_W / 2, 75, "bold 34px sans-serif", "#ffd97d");

  if (images[rankKey]) {
    ctx.drawImage(images[rankKey], CANVAS_W / 2 - 115, 115, 230, 230);
  }
  if (images.trophy) {
    ctx.drawImage(images.trophy, 330, 175, 110, 110);
  }
  if (images.cert) {
    ctx.drawImage(images.cert, 840, 175, 110, 110);
  }

  drawTextShadow(ctx, rankTitle, CANVAS_W / 2, 375, "bold 30px sans-serif", "#ffe880");

  drawRoundedRect(ctx, 290, 420, 700, 150, 16, "#231a16", "#f2b84b", 3);
  drawTextShadow(ctx, `누적 총 매출: ${state.totalSales.toLocaleString()}원`, CANVAS_W / 2, 462, "bold 24px sans-serif", "#ffffff");
  drawTextShadow(
    ctx,
    `총 서빙 수: ${state.servedCount}개   |   Perfect 판정: ${state.perfectCount}회   |   Miss: ${state.missedCount}회`,
    CANVAS_W / 2,
    515,
    "20px sans-serif",
    "#ffd9a0"
  );

  drawRoundedRect(ctx, HITBOXES.endingReplay.x, HITBOXES.endingReplay.y, HITBOXES.endingReplay.w, HITBOXES.endingReplay.h, 14, "#6b4c35", "#ffd9a0", 3);
  drawTextShadow(ctx, "처음부터 다시 하기", HITBOXES.endingReplay.x + HITBOXES.endingReplay.w / 2, HITBOXES.endingReplay.y + 32, "bold 22px sans-serif", "#ffffff");

  drawRoundedRect(ctx, HITBOXES.endingEndless.x, HITBOXES.endingEndless.y, HITBOXES.endingEndless.w, HITBOXES.endingEndless.h, 14, "#d97b29", "#ffe099", 3);
  drawTextShadow(ctx, "무한 모드 계속하기 →", HITBOXES.endingEndless.x + HITBOXES.endingEndless.w / 2, HITBOXES.endingEndless.y + 32, "bold 22px sans-serif", "#ffffff");
}
