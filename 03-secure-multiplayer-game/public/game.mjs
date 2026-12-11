import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-window');
const context = canvas.getContext('2d');

const AVATAR_SIZE = 20;
const ITEM_SIZE = 10;
const SPEED = 5;

const keys = {};
let me = null;
let players = {};
let collectibles = [];

socket.on('connect', () => {
  me = new Player({
    x: Math.floor(Math.random() * (canvas.width - AVATAR_SIZE)),
    y: Math.floor(Math.random() * (canvas.height - AVATAR_SIZE)),
    score: 0,
    id: socket.id
  });
  socket.emit('new-player', { x: me.x, y: me.y, score: me.score, id: me.id });
});

socket.on('players', data => {
  players = data;
  if (me && players[me.id]) me.score = players[me.id].score;
});

socket.on('collectibles', data => {
  collectibles = data;
});

document.addEventListener('keydown', event => {
  keys[event.key] = true;
});
document.addEventListener('keyup', event => {
  keys[event.key] = false;
});

function currentDirection() {
  if (keys['ArrowUp'] || keys['w'] || keys['W']) return 'up';
  if (keys['ArrowDown'] || keys['s'] || keys['S']) return 'down';
  if (keys['ArrowLeft'] || keys['a'] || keys['A']) return 'left';
  if (keys['ArrowRight'] || keys['d'] || keys['D']) return 'right';
  return null;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function update() {
  if (me) {
    const dir = currentDirection();
    if (dir) {
      me.movePlayer(dir, SPEED);
      me.x = clamp(me.x, 0, canvas.width - AVATAR_SIZE);
      me.y = clamp(me.y, 0, canvas.height - AVATAR_SIZE);
      socket.emit('move-player', { id: me.id, x: me.x, y: me.y });
    }

    collectibles.forEach(item => {
      if (me.collision(item)) {
        socket.emit('collectible-collected', { collectibleId: item.id });
      }
    });
  }

  draw();
  requestAnimationFrame(update);
}

function draw() {
  context.clearRect(0, 0, canvas.width, canvas.height);

  collectibles.forEach(item => {
    context.fillStyle = '#f1c40f';
    context.beginPath();
    context.arc(item.x, item.y, ITEM_SIZE / 2, 0, Math.PI * 2);
    context.fill();
  });

  Object.values(players).forEach(player => {
    const isMe = me && player.id === me.id;
    context.fillStyle = isMe ? '#2ecc71' : '#3498db';
    context.fillRect(player.x, player.y, AVATAR_SIZE, AVATAR_SIZE);

    context.fillStyle = '#111';
    context.font = '12px monospace';
    context.fillText(`${player.score}`, player.x + 2, player.y - 4);
  });

  context.fillStyle = '#2c3e50';
  context.font = '14px monospace';
  if (me && Object.keys(players).length > 0) {
    context.fillText(me.calculateRank(Object.values(players)), 10, 20);
  }
}

update();
