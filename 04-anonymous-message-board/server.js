'use strict';

require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');

const apiRoutes = require('./routes/api.js');
const fccTestingRoutes = require('./routes/fcctesting.js');

const app = express();

// Security headers
app.use(helmet.frameguard({ action: 'sameorigin' }));
app.use(helmet.dnsPrefetchControl({ allow: false }));
app.use(helmet.referrerPolicy({ policy: 'same-origin' }));
app.use(helmet.xContentTypeOptions());

app.use(cors({
  origin: '*',
  exposedHeaders: [
    'X-Frame-Options',
    'X-DNS-Prefetch-Control',
    'Referrer-Policy'
  ]
}));

app.use('/public', express.static(process.cwd() + '/public'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Frontend
app.get('/', function (req, res) {
  res.sendFile(process.cwd() + '/views/index.html');
});

app.get('/b/:board/', function (req, res) {
  res.sendFile(process.cwd() + '/views/board.html');
});

app.get('/b/:board/:threadid', function (req, res) {
  res.sendFile(process.cwd() + '/views/thread.html');
});

// FCC testing
fccTestingRoutes(app);

// API
apiRoutes(app);

// 404
app.use(function (req, res) {
  res.status(404).type('text').send('Not Found');
});

// Error handler
app.use(function (err, req, res, next) {
  console.error(err.message);

  res.status(500).json({
    error: 'Internal server error'
  });
});

module.exports = app;

// Database and server startup
async function startServer() {
  let uri = process.env.DB;

  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();

    uri = mongod.getUri();

    console.log('Using MongoDB in-memory');
  }

  await mongoose.connect(uri);

  console.log('Connected to MongoDB');

  const listener = app.listen(
    process.env.PORT || 3000,
    function () {
      console.log(
        'Your app is listening on port ' +
        listener.address().port
      );
    }
  );
}

startServer().catch(function (error) {
  console.error('Startup error:', error.message);
  process.exit(1);
});