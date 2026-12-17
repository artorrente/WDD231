import { qs, getLocalStorage, setLocalStorage } from "./utils.js";
import { setupMenu } from "./menu.js";
import { loadGame, saveGame, createGame } from "./save.js";

setupMenu();

const IMAGES = {
  forest: "images/normalBackground.png",
  town: "images/TownBackground.png",
  townSighting: "images/townnormalBackground.png",
  warrior: {
    passive: "images/warrior-passive.png",
    aggressive: "images/warrior-aggressive.png",
  },
  wizard: {
    passive: "images/wizard-passive.png",
    aggressive: "images/wizard-aggressive.png",
  },
  enemies: {
    spider: "images/spider.png",
    birdman: "images/birdman.png",
    zombie: "images/zombie.png",
  },
};

const CHARACTERS = ["warrior", "wizard"];
const ENEMIES = Object.keys(IMAGES.enemies);
const STORAGE_KEY = "character";
const ENEMY_HEALTH = 3;
const ATTACK_TIME = 1000;
const PLAYER_HEALTH = 5;
const POTION_HEAL = 3;
const ENEMY_DAMAGE = 1;
const ENEMY_ATTACK_TIME = 2000;
const ENEMY_LUNGE_TIME = 350;
const LEVEL_UP_EXPERIENCE = 200;
const MIN_EXPERIENCE = 100;
const MAX_EXPERIENCE = 150;
const TOWN_CHANCE_PER_SECOND = 0.2;
const TOWN_DURATION = 5000;
const MIN_HEAL = 0.25;
const MAX_HEAL = 0.5;
const STAT_POINTS_PER_LEVEL = 5;
const STAT_UPGRADE = 0.25;
const MIN_SHOP_ITEMS = 2;
const MAX_SHOP_ITEMS = 5;
const SELL_RATE = 0.5;
const WEAPON_TYPES = ["sword", "axe", "bow", "mace", "spear", "staff", "dagger", "crossbow", "halberd", "scythe", "wand", "flail", "whip", "katana", "rapier", "club", "hammer", "trident", "sling", "chakram"];
const ARMOR_TYPES = ["helmet", "chestplate", "leggings", "boots", "shield", "gauntlets", "cloak", "bracers", "greaves", "pauldrons"];
const POTION_DROP_CHANCE = 0.5;
const MIN_POTIONS = 1;
const MAX_POTIONS = 3;

const MIN_GOLD = 5;
const MAX_GOLD = 150;
const LOOT_DROP_CHANCE = 0.4;
const GEAR_DROP_CHANCE = 0.25;
const GEAR_ENCHANT_CHANCE = 0.3;
const PLAIN_GEAR_PRICE = 10;

const LOOT = {
  spider: [
    { name: "Spider Silk", value: 12, chance: 0.6 },
    { name: "Venom Sac", value: 36, chance: 0.3 },
    { name: "Spider Queen's Eye", value: 48, chance: 0.1 },
  ],
  birdman: [
    { name: "Ragged Feather", value: 12, chance: 0.6 },
    { name: "Sharp Talon", value: 40, chance: 0.3 },
    { name: "Golden Plume", value: 180, chance: 0.1 },
  ],
  zombie: [
    { name: "Rotten Cloth", value: 8, chance: 0.6 },
    { name: "Old Coin Pouch", value: 60, chance: 0.3 },
    { name: "Cursed Amulet", value: 200, chance: 0.1 },
  ],
};

const gameArea = qs("#game");
const startScreen = qs("#start-screen");
const continueButton = qs("#continue-button");
const newGameButton = qs("#new-game-button");
const startMessage = qs("#start-message");
const newGameModal = qs("#new-game-modal");
const confirmNewGameButton = qs("#confirm-new-game-button");
const gameOver = qs("#game-over");
const gameOverTitle = qs("#game-over-title");
const gameOverMessage = qs("#game-over-message");

const townButton = qs("#town-button");
const townPanel = qs("#town");
const marketButton = qs("#market-button");
const enchanterButton = qs("#enchanter-button");
const healerButton = qs("#healer-button");
const leaveTownButton = qs("#leave-town-button");
const marketModal = qs("#market-modal");
const marketGold = qs("#market-gold");
const marketArmor = qs("#market-armor");
const marketWeapons = qs("#market-weapons");
const marketInventory = qs("#market-inventory");
const marketMessage = qs("#market-message");
const sellButton = qs("#sell-button");
const levelUpModal = qs("#level-up-modal");
const statPointsText = qs("#stat-points");
const statButtons = document.querySelectorAll(".stat-button");

const scene = qs("#scene");
const status = qs("#status");
const player = qs("#player");
const passiveImg = qs("#player-passive");
const aggressiveImg = qs("#player-aggressive");
const enemyBox = qs("#enemy");
const enemyImg = qs("#enemy-img");
const enemyHealthBar = qs("#enemy-health");
const playerLevel = qs("#player-level");
const playerHealthBar = qs("#player-health");
const attackButton = qs("#attack-button");
const potionButton = qs("#potion-button");
const walkButton = qs("#walk-button");
const saveWarning = qs("#save-warning");

let game = null;
let character = null;
let wHeld = false;
let heldTime = 0;
let lastFrame = 0;
let nextBattleAt = randomBattleTime();
let inBattle = false;
let isAttacking = false;
let enemy = null;
let enemyHealth = 0;
let enemyAttackTimer = null;

let inTown = false;
let townSightingTimer = null;
let enchantments = null;
let marketStock = null;

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function randomBattleTime() {
  return 2000 + Math.random() * 1000;
}

function setStatus(message) {
  status.textContent = message;
}

function loadCharacter() {
  const saved = getLocalStorage(STORAGE_KEY);

  if (CHARACTERS.includes(saved)) {
    return saved;
  }

  const chosen = pick(CHARACTERS);
  setLocalStorage(STORAGE_KEY, chosen);
  return chosen;
}

function showStartScreen() {
  continueButton.hidden = loadGame() === null;
}

function showGameOver() {
  character = null;  
  scene.hidden = true;
  gameArea.classList.add("game-over");

  gameOver.hidden = false;
  gameOverMessage.textContent = `You were defeated by the ${enemy}.`;
  startMessage.textContent = "";
  continueButton.textContent = "Try Again";
  startScreen.hidden = false;
  showStartScreen();


  gameOverTitle.focus({ preventScroll: true });
}

function continueGame() {
  const saved = loadGame();

  if (saved) {
    startGame(saved);
  } else {
    showStartScreen();
  }
}

function askNewGame() {
  if (loadGame()) {
    newGameModal.showModal();
  } else {
    newGame();
  }
}

async function newGame() {
  continueButton.disabled = true;
  newGameButton.disabled = true;
  startMessage.textContent = "";

  try {
    const created = await createGame();
    setLocalStorage(STORAGE_KEY, pick(CHARACTERS));
    startGame(created);
  } catch (error) {
    console.error("Could not start a new game:", error);
    startMessage.textContent = "Could not start a new game. Please try again.";
  } finally {
    continueButton.disabled = false;
    newGameButton.disabled = false;
  }
}


function save() {
  const message = saveGame(game) ? "" : "Your progress can't be saved in this browser.";

  if (saveWarning.textContent !== message) {
    saveWarning.textContent = message;
  }
}

function startWalking() {
  if (wHeld || !character || inBattle || inTown || isModalOpen()) return;

  wHeld = true;
  player.classList.add("bouncing");
  lastFrame = performance.now();
  requestAnimationFrame(walk);
}

function stopWalking() {
  wHeld = false;
  player.classList.remove("bouncing");
}

function startGame(data) {
  game = data;
  character = loadCharacter();

  game.player.maxHealth ??= PLAYER_HEALTH;
  game.player.defense ??= 0;
  game.player.gold ??= 0;
  game.player.statPoints ??= 0;

  if (!(game.player.health > 0)) {
    game.player.health = game.player.maxHealth;
  }

  game.player.experience ??= 0;
  updatePlayer();
  save();

  passiveImg.src = IMAGES[character].passive;
  passiveImg.alt = `Your ${character}`;
  aggressiveImg.src = IMAGES[character].aggressive;

  gameArea.style.backgroundImage = `url("${IMAGES.forest}")`;
  gameArea.classList.remove("game-over");
  startScreen.hidden = true;
  scene.hidden = false;
  setStatus("");
  heldTime = 0;

  if (game.player.statPoints > 0) {
    openLevelUp();
  }
}

function walk(now) {
  if (!wHeld) return;

  const elapsed = now - lastFrame;
  heldTime += elapsed;
  lastFrame = now;
  
  if (heldTime >= nextBattleAt) {
    startBattle();
    return;
  }

  maybeShowTown(elapsed);
  requestAnimationFrame(walk);
}

document.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "w") {
    startWalking();
  }
});

document.addEventListener("keyup", (event) => {
  if (event.key.toLowerCase() === "w") {
    stopWalking();
  }
});

window.addEventListener("blur", stopWalking);

walkButton.addEventListener("pointerdown", (event) => {
  startWalking();
  walkButton.setPointerCapture(event.pointerId);
});
walkButton.addEventListener("pointerup", stopWalking);
walkButton.addEventListener("pointercancel", stopWalking);

walkButton.addEventListener("keydown", (event) => {
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    startWalking();
  }
});
walkButton.addEventListener("keyup", (event) => {
  if (event.key === " " || event.key === "Enter") {
    stopWalking();
  }
});

walkButton.addEventListener("contextmenu", (event) => event.preventDefault());

function updateHealthBar() {
  enemyHealthBar.style.width = `${(enemyHealth / ENEMY_HEALTH) * 100}%`;
}

function updatePlayer() {
  const { level, health, maxHealth, healthPotions } = game.player;

  playerLevel.textContent = `Level ${level}`;
  playerHealthBar.style.width = `${(health / maxHealth) * 100}%`;
  potionButton.textContent = `Use Potion (${healthPotions})`;

  const canUse = healthPotions > 0 && health < maxHealth;
  if (!canUse && document.activeElement === potionButton) {
    attackButton.focus({ preventScroll: true });
  }
  potionButton.disabled = !canUse;
}

function isFighting() {
  return inBattle && enemyHealth > 0 && game.player.health > 0;
}

function startBattle() {
  hideTownSighting();
  stopWalking();
  heldTime = 0;
  nextBattleAt = randomBattleTime();

  inBattle = true;
  enemy = pick(ENEMIES);
  enemyHealth = ENEMY_HEALTH;
  updateHealthBar();

  enemyImg.src = IMAGES.enemies[enemy];
  enemyImg.alt = `A ${enemy}`;
  enemyBox.classList.remove("defeated");
  gameArea.classList.add("in-battle");
  attackButton.focus({ preventScroll: true });

  setStatus(`A ${enemy} attacks!`);
  enemyAttackTimer = setInterval(enemyAttack, ENEMY_ATTACK_TIME);
}

function enemyAttack() {
  if (!isFighting() || document.hidden) return;

  enemyBox.classList.add("attacking");
  player.classList.add("hit");
  setTimeout(() => {
    enemyBox.classList.remove("attacking");
    player.classList.remove("hit");
  }, ENEMY_LUNGE_TIME);

  const damage = ENEMY_DAMAGE / (1 + game.player.defense);
  game.player.health = Math.max(0, roundTo(game.player.health - damage, 1));
  updatePlayer();
  save();

  if (game.player.health <= 0) {
    loseBattle();
  } else {
    setStatus(`The ${enemy} hit you! Health: ${game.player.health}/${game.player.maxHealth}`);
  }
}

function drinkPotion() {
  const {maxHealth } = game.player;
  if (!isFighting() || game.player.healthPotions <= 0 || game.player.health >= maxHealth) return;

  game.player.healthPotions -= 1;
  game.player.health = Math.min(maxHealth, game.player.health + POTION_HEAL);
  updatePlayer();
  save();
  setStatus(`You drank a potion! Health: ${game.player.health}/${maxHealth}`);
}

function attack() {
  if (!isFighting() || isAttacking) return;

  isAttacking = true;
  player.classList.add("attacking");
  enemyBox.classList.add("hit");

  enemyHealth = Math.max(0, enemyHealth - game.player.attack);
  updateHealthBar();

  setTimeout(() => {
    player.classList.remove("attacking");
    enemyBox.classList.remove("hit");
    isAttacking = false;

    if (enemyHealth <= 0) {
      winBattle();
    }
  }, ATTACK_TIME);
}

function winBattle() {
  enemyBox.classList.add("defeated");
  setStatus(`You defeated the ${enemy}! ${giveRewards()}`);
  updatePlayer();
  save();
  endBattle();

  if (game.player.statPoints > 0) 
  {
    openLevelUp();
  }
}

function giveRewards() {
  const experience = randomInt(MIN_EXPERIENCE, MAX_EXPERIENCE);
  let message = `+${experience} XP`;

  game.player.experience += experience;

  if (Math.random() < POTION_DROP_CHANCE) {
    const potions = randomInt(MIN_POTIONS, MAX_POTIONS);
    game.player.healthPotions += potions;
    message += `, +${potions} ${potions === 1 ? "potion" : "potions"}`;
  }
    const gold = randomInt(MIN_GOLD, MAX_GOLD);
  game.player.gold += gold;
  message += `, +${gold} gold`;

  if (Math.random() < LOOT_DROP_CHANCE) {
    const table = LOOT[enemy];
    const drop = table[weightedIndex(table)];
    game.inventory.push({
      type: "loot",
      name: drop.name,
      value: drop.value,
    });
    message += `, found ${drop.name}`;
  }

  if (Math.random() < GEAR_DROP_CHANCE) {
    const gear = makeDroppedGear();
    game.inventory.push(gear);
    message += `, found a ${gear.name}`;
  }

  if (game.player.experience >= LEVEL_UP_EXPERIENCE) {
    while (game.player.experience >= LEVEL_UP_EXPERIENCE) {
      game.player.experience -= LEVEL_UP_EXPERIENCE;
      game.player.level += 1;
      game.player.statPoints += STAT_POINTS_PER_LEVEL;
    }
    message += `. Level up! You are now level ${game.player.level}`;
  }

  return message;
}

function loseBattle() {
  setStatus(`The ${enemy} defeated you!`);
  endBattle(showGameOver);
}

function endBattle(onEnd) {
  clearInterval(enemyAttackTimer);

  setTimeout(() => {
    gameArea.classList.remove("in-battle");
    inBattle = false;
    onEnd?.();

    if (document.activeElement === attackButton || document.activeElement === potionButton) {
      walkButton.focus({ preventScroll: true });
    }
  }, 600);
}

function setBackground(image) {
  gameArea.style.backgroundImage = `url("${image}")`;
}

function isModalOpen() {
  return document.querySelector("dialog[open]") !== null;
}

function roundTo(value, decimals) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

async function fetchJson(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Request Failed: ${response.status}`);
  }
  return response.json();
}

function maybeShowTown(elapsed) {
  if (townSightingTimer) {
    return;
  }
  if (Math.random() < TOWN_CHANCE_PER_SECOND * (elapsed / 1000)) {
    showTownSighting();
  }
}

function showTownSighting() {
  setBackground(IMAGES.townSighting);
  townButton.hidden = false;
  townSightingTimer = setTimeout(hideTownSighting, TOWN_DURATION);
}

function hideTownSighting() {
  clearTimeout(townSightingTimer);
  townSightingTimer = null;
  if (document.activeElement === townButton) {
    walkButton.focus({ preventScroll: true });
  }
  townButton.hidden = true;
  setBackground(IMAGES.forest);
}

function enterTown() {
  stopWalking();
  hideTownSighting();
  inTown = true;
  marketStock = null;
  enchanterButton.textContent = "Coming Soon";
  setBackground(IMAGES.town);
  gameArea.classList.add("in-town");
  townPanel.hidden = false;
  setStatus("You arrive in town. No monsters here, but you can rest and shop.");
  marketButton.focus({ preventScroll: true });
}

function leaveTown() {
  inTown = false;
  townPanel.hidden = true;
  gameArea.classList.remove("in-town");
  setBackground(IMAGES.forest);
  setStatus("You leave town and return to the forest.");
  walkButton.focus({ preventScroll: true });
}

function visitHealer() {
  const { maxHealth, health } = game.player;
  if (health >= maxHealth) {
    setStatus("You are already at full health.");
    return;
  }

  const percent = MIN_HEAL + Math.random() * (MAX_HEAL - MIN_HEAL);
  const healAmount = Math.ceil(maxHealth * percent);
  game.player.health = Math.min(maxHealth, health + healAmount);
  updatePlayer();
  save();
  setStatus(`The healer restores your health by ${healAmount}. Health: ${game.player.health}/${maxHealth}`);
}

function visitEnchanter() {
  setStatus("The enchanter is not available yet. Coming soon!");
}

async function loadEnchantments() {
  if (enchantments) {
    return enchantments;
  }
  const [weapons, armors] = await Promise.all([
    fetchJson("data/WeaponEnchants.json"),
    fetchJson("data/ArmorEnchants.json"),
  ]);
  enchantments = { weapons, armors };
  return enchantments;
}
function weightedIndex(tiers) {
  const total = tiers.reduce((sum, tier) => sum + tier.chance, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < tiers.length; i++) {
    roll -= tiers[i].chance;
    if (roll <= 0) {
      return i;
    }
  }
  return tiers.length - 1;
}

function randomEnchant(table) {
  const stat = pick(Object.keys(table));
  const tiers = table[stat];
  const tier = weightedIndex(tiers);
  return { stat, tier, name: tiers[tier].name, bonus: tiers[tier].bonus };
}

function makeItem(table, bases, type) {
  const enchant = randomEnchant(table);
  return {
    type,
    name: `${pick(bases)} of ${enchant.name}`,
    enchant,
    price: 20 * (enchant.tier + 1) ** 2
  };
}

function makeStock(table, bases, type) {
  const count = randomInt(MIN_SHOP_ITEMS, MAX_SHOP_ITEMS);
  return Array.from({ length: count }, () => makeItem(table, bases, type));
}

function makeDroppedGear() {
  const isWeapon = Math.random() < 0.5;
  const type = isWeapon ? "weapon" : "armor";
  const bases = isWeapon ? WEAPON_TYPES : ARMOR_TYPES;
  const table = isWeapon ? enchantments?.weapons : enchantments?.armors;

  if (table && Math.random() < GEAR_ENCHANT_CHANCE) {
    return makeItem(table, bases, type);
  }
  return {
    type,
    name: `plain ${pick(bases)}`,
    enchant: null,
    price: PLAIN_GEAR_PRICE,
  };
}

function describeEnchant({ stat, bonus }) {
  const label = stat.replace(/([A-Z])/g, " $1").toLowerCase();
  return `+${Math.round(bonus * 100)}% ${label}`;
}

function sellValue(item) {
  return item.value ?? Math.floor((item.price ?? 0) * SELL_RATE);
}

async function openMarket() {
  try {
    await loadEnchantments();
  }
  catch (error) {
    console.error("Could not load enchantments:", error);
    setStatus("Could not load enchantments. Please try again later.");
    return;
  }
  marketStock ??= {
    weapons: makeStock(enchantments.weapons, WEAPON_TYPES, "weapon"),
    armors: makeStock(enchantments.armors, ARMOR_TYPES, "armor"),
  };
  marketMessage.textContent = "";
  renderMarket();
  marketModal.showModal();
}

function renderMarket() {
  marketGold.textContent = `Gold: ${game.player.gold}`;
  renderItems(marketArmor, marketStock.armors, "sold out", (item) => describeEnchant(item.enchant), (item, index) => buyButton(item, () => buyItem(marketStock.armors, index)));
  renderItems(marketWeapons, marketStock.weapons, "sold out", (item) => describeEnchant(item.enchant), (item, index) => buyButton(item, () => buyItem(marketStock.weapons, index)));
  renderItems(marketInventory, game.inventory, "You have no inventory to sell", (item) => (item.enchant ? `${describeEnchant(item.enchant)} · ` : "") + `sell for ${sellValue(item)} gold`);
  const total = game.inventory.reduce((sum, item) => sum + sellValue(item), 0);
  sellButton.textContent = `Sell All (${total} gold)`;
  sellButton.disabled = total === 0;
}

function renderItems(list, items, emptyText, getDetail, makeButton) {
  list.replaceChildren();
  if (items.length === 0) {
    const empty = document.createElement("li");
    empty.className = "market-empty";
    empty.textContent = emptyText;
    list.append(empty);
    return;
  }
  items.forEach((item, index) => {
    const row = document.createElement("li");
    row.className = "market-item";
    
    const name = document.createElement("span");
    name.className = "market-item-name";
    name.textContent = item.name;

    const detail = document.createElement("span");
    detail.className = "market-item-detail";
    detail.textContent = getDetail(item);

    row.append(name, detail);
    if (makeButton) row.append(makeButton(item, index));
    list.append(row);
  });
}

function buyButton(item, onBuy) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "button market-buy";
  button.textContent = `Buy for ${item.price} gold`;
  button.disabled = game.player.gold < item.price;
  button.addEventListener("click", onBuy);
  return button;
}

function buyItem(stock, index) {
  const [item] = stock.splice(index, 1);
  game.player.gold -= item.price;
  game.inventory.push(item);
  save();
  marketMessage.textContent = `You bought ${item.name}.`;
  renderMarket();
}

function sellLoot() {
  const total = game.inventory.reduce((sum, item) => sum + sellValue(item), 0);
  game.player.gold += total;
  game.inventory = [];
  save();
  marketMessage.textContent = `You sold your loot for ${total} gold.`;
  renderMarket();
}

const STAT_UPGRADES = {
  attack: {
    label: "Attack",
    current: (p) => p.attack,
    upgrade(p) {
      p.attack = roundTo(p.attack * (1 + STAT_UPGRADE), 2);
    },
  },
  health: {
    label: "Health",
    current: (p) => p.maxHealth,
    upgrade(p) {
      const gain = Math.max(1, Math.round(p.maxHealth * STAT_UPGRADE));
      p.maxHealth += gain;
      p.health += gain;
    },
  },
  defense: {
    label: "Defense",
    current: (p) => p.defense,
    upgrade(p) {
      p.defense = roundTo(p.defense + STAT_UPGRADE, 2);
    },
  },
};

function openLevelUp() {
  renderLevelUp();
  if (!levelUpModal.open) {
    levelUpModal.showModal();
  }
}

function renderLevelUp() {
  const points = game.player.statPoints;
  statPointsText.textContent =
    `You have ${points} ${points === 1 ? "point" : "points"} to spend. Each point raises a stat by 25%.`;

  statButtons.forEach((button) => {
    const stat = STAT_UPGRADES[button.dataset.stat];
    const preview = { ...game.player };
    stat.upgrade(preview);
    button.textContent = `${stat.label}: ${stat.current(game.player)} → ${stat.current(preview)}`;
  });
}

function spendPoint(stat) {
  if (game.player.statPoints <= 0) return;

  STAT_UPGRADES[stat].upgrade(game.player);
  game.player.statPoints -= 1;
  updatePlayer();
  save();

  if (game.player.statPoints > 0) {
    renderLevelUp();
  } else {
    levelUpModal.close();
  }
}

continueButton.addEventListener("click", continueGame);
newGameButton.addEventListener("click", askNewGame);
confirmNewGameButton.addEventListener("click", () => {
  newGameModal.close();
  newGame();
});
attackButton.addEventListener("click", attack);
potionButton.addEventListener("click", drinkPotion);

townButton.addEventListener("click", enterTown);
leaveTownButton.addEventListener("click", leaveTown);
healerButton.addEventListener("click", visitHealer);
enchanterButton.addEventListener("click", visitEnchanter);
marketButton.addEventListener("click", openMarket);
sellButton.addEventListener("click", sellLoot);

statButtons.forEach((button) => {
  button.addEventListener("click", () => spendPoint(button.dataset.stat));
});

levelUpModal.addEventListener("cancel", (event) => event.preventDefault());

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

showStartScreen();