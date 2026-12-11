require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const expect = require('chai');
const socket = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');

const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner.js');

const app = express();

// Security headers (helmet 3.x)
app.use(helmet.noSniff());                       // X-Content-Type-Options: nosniff
app.use(helmet.xssFilter());                     // X-XSS-Protection: 1; mode=block
app.use(helmet.noCache());                       // Cache-Control / Surrogate-Control / Pragma / Expires
app.use(helmet.hidePoweredBy({ setTo: 'PHP 7.4.3' })); // X-Powered-By: PHP 7.4.3

// Đặt lại tường minh để chắc chắn đúng giá trị FCC yêu cầu
app.use(function (req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Surrogate-Control', 'no-store');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('X-Powered-By', 'PHP 7.4.3');
  next();
});

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

//For FCC testing purposes and enables user to connect from outside the hosting platform
app.use(cors({
  origin: '*',
  exposedHeaders: [
    'X-Powered-By',
    'X-XSS-Protection',
    'X-Content-Type-Options',
    'Surrogate-Control',
    'Cache-Control',
    'Pragma',
    'Expires'
  ]
}));

// Index page (static HTML)
app.route('/')
  .get(function (req, res) {
    res.sendFile(process.cwd() + '/views/index.html');
  });

//For FCC testing purposes
fccTestingRoutes(app);

// 404 Not Found Middleware
app.use(function(req, res, next) {
  res.status(404)
    .type('text')
    .send('Not Found');
});

const portNum = process.env.PORT || 3000;

// Set up server and tests
const server = app.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV==='test') {
    console.log('Running Tests...');
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.error(error);
      }
    }, 1500);
  }
});

// ---------------------------------------------------------------
// Game state + real time sync via Socket.io
// ---------------------------------------------------------------
const io = socket(server);

const players = {};
const collectibles = [];

function randomCollectible() {
  return {
    id: `${Date.now()}-${Math.floor(Math.random() * 100000)}`,
    x: 10 + Math.floor(Math.random() * 620),
    y: 10 + Math.floor(Math.random() * 460),
    value: 1
  };
}

for (let i = 0; i < 10; i += 1) {
  collectibles.push(randomCollectible());
}

io.on('connection', client => {
  client.emit('collectibles', collectibles);

  client.on('new-player', player => {
    players[client.id] = {
      id: client.id,
      x: Number(player.x) || 0,
      y: Number(player.y) || 0,
      score: Number(player.score) || 0
    };
    io.emit('players', players);
  });

  client.on('move-player', position => {
    if (!players[client.id]) return;
    players[client.id].x = Number(position.x) || 0;
    players[client.id].y = Number(position.y) || 0;
    io.emit('players', players);
  });

  client.on('collectible-collected', ({ collectibleId }) => {
    const player = players[client.id];
    const index = collectibles.findIndex(item => item.id === collectibleId);
    if (!player || index === -1) return;

    player.score += collectibles[index].value;
    collectibles[index] = randomCollectible();

    io.emit('players', players);
    io.emit('collectibles', collectibles);
  });

  client.on('disconnect', () => {
    delete players[client.id];
    io.emit('players', players);
  });
});

module.exports = app; // For testing
