// main.js — bootstrap: find the canvas, start the match, expose a tiny
// debug handle the playtest script reads (window.__game) to check state
// without touching the game's own code paths.

import { Game } from './game.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__game = game;
game.start();
