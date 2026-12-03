import { qs, getLocalStorage, setLocalStorage } from "./utils.js";
import { setupMenu } from "./menu.js";
import { loadGame, saveGame, createGame } from "./save.js";

setupMenu();

const IMAGES = {
  forest: "images/forest.webp",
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
const POTION_DROP_CHANCE = 0.5;
const MIN_POTIONS = 1;
const MAX_POTIONS = 3;

const gameArea = qs("#game");
const startScreen = qs("#start-screen");
const continueButton = qs("#continue-button");
const newGameButton = qs("#new-game-button");
const startMessage = qs("#start-message");
const gameOver = qs("#game-over");
const gameOverTitle = qs("#game-over-title");
const gameOverMessage = qs("#game-over-message");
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

async function newGame() {
  if (loadGame() && !confirm("Start a new game? Your saved game will be replaced.")) return;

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

function startGame(data) {
  game = data;
  character = loadCharacter();

  if (!(game.player.health > 0)) {
    game.player.health = PLAYER_HEALTH;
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
}

function save() {
  const message = saveGame(game) ? "" : "Your progress can't be saved in this browser.";

  if (saveWarning.textContent !== message) {
    saveWarning.textContent = message;
  }
}

function startWalking() {
  if (wHeld || !character || inBattle) return;

  wHeld = true;
  player.classList.add("bouncing");
  lastFrame = performance.now();
  requestAnimationFrame(walk);
}

function stopWalking() {
  wHeld = false;
  player.classList.remove("bouncing");
}

function walk(now) {
  if (!wHeld) return;

  heldTime += now - lastFrame;
  lastFrame = now;

  if (heldTime >= nextBattleAt) {
    startBattle();
    return;
  }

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
  const { level, health, healthPotions } = game.player;

  playerLevel.textContent = `Level ${level}`;
  playerHealthBar.style.width = `${(health / PLAYER_HEALTH) * 100}%`;
  potionButton.textContent = `Use Potion (${healthPotions})`;

  const canUse = healthPotions > 0 && health < PLAYER_HEALTH;
  if (!canUse && document.activeElement === potionButton) {
    attackButton.focus({ preventScroll: true });
  }
  potionButton.disabled = !canUse;
}

function isFighting() {
  return inBattle && enemyHealth > 0 && game.player.health > 0;
}

function startBattle() {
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

  game.player.health = Math.max(0, game.player.health - ENEMY_DAMAGE);
  updatePlayer();
  save();

  if (game.player.health <= 0) {
    loseBattle();
  } else {
    setStatus(`The ${enemy} hit you! Health: ${game.player.health}/${PLAYER_HEALTH}`);
  }
}

function drinkPotion() {
  if (!isFighting() || game.player.healthPotions <= 0 || game.player.health >= PLAYER_HEALTH) return;

  game.player.healthPotions -= 1;
  game.player.health = Math.min(PLAYER_HEALTH, game.player.health + POTION_HEAL);
  updatePlayer();
  save();
  setStatus(`You drank a potion! Health: ${game.player.health}/${PLAYER_HEALTH}`);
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

  if (game.player.experience >= LEVEL_UP_EXPERIENCE) {
    while (game.player.experience >= LEVEL_UP_EXPERIENCE) {
      game.player.experience -= LEVEL_UP_EXPERIENCE;
      game.player.level += 1;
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

continueButton.addEventListener("click", continueGame);
newGameButton.addEventListener("click", newGame);
attackButton.addEventListener("click", attack);
potionButton.addEventListener("click", drinkPotion);

showStartScreen();