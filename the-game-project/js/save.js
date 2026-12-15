import { getLocalStorage, setLocalStorage } from "./utils.js";

const PLAYER_KEY = "player";
const INVENTORY_KEY = "inventory";

async function fetchJson(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  return response.json();
}

function isPlayer(data) {
  return [data?.level, data?.attack, data?.healthPotions].every(Number.isFinite);
}

export function loadGame() {
  const player = getLocalStorage(PLAYER_KEY);
  const inventory = getLocalStorage(INVENTORY_KEY);

  return isPlayer(player) && Array.isArray(inventory) ? { player, inventory } : null;
}

export function saveGame({ player, inventory }) {
  const playerSaved = setLocalStorage(PLAYER_KEY, player);
  const inventorySaved = setLocalStorage(INVENTORY_KEY, inventory);

  return playerSaved && inventorySaved;
}

export async function createGame() {
  const [player, inventory] = await Promise.all([
    fetchJson("data/player.json"),
    fetchJson("data/inventory.json"),
  ]);

  const game = { player, inventory };
  saveGame(game);
  return game;
}