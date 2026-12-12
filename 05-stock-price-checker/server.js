'use strict';

require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');

const apiRoutes = require('./routes/api.js');
const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner');

const app = express();

// Proxy configuration for Render
if (process.env.RENDER === 'true') {
  app.set('trust proxy', 1);
}

// Security headers
app.use(helmet({
  contentSecurityPolicy: false
}));

app.use(helmet.contentSecurityPolicy({
  useDefaults: false,
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'"]
  }
}));

// Static files
app.use(
  '/public',
  express.static(process.cwd() + '/public')
);

// For FCC testing purposes only
app.use(cors({
  origin: '*',
  exposedHeaders: ['Content-Security-Policy']
}));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Index page
app.route('/')
  .get(function (req, res) {
    res.sendFile(process.cwd() + '/views/index.html');
  });

// FCC testing routes
app.get('/_api/app-info', function (req, res) {
  res.json({
    headers: res.getHeaders()
  });
});

fccTestingRoutes(app);

// API routes
apiRoutes(app);

// 404 Not Found
app.use(function (req, res) {
  res.status(404)
    .type('text')
    .send('Not Found');
});

// Export for functional tests
module.exports = app;

// Start server
async function startServer() {
  let uri = process.env.DB;

  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
    console.log('Using MongoDB in-memory');
  }

  if (!process.env.IP_HASH_SECRET) {
    throw new Error('Missing IP_HASH_SECRET');
  }

  await mongoose.connect(uri);
  await mongoose.model('Stock').init();

  console.log('Connected to MongoDB');

  const listener = app.listen(
    process.env.PORT || 3000,
    function () {
      console.log(
        'Your app is listening on port ' +
        listener.address().port
      );

      if (process.env.NODE_ENV === 'test') {
        console.log('Running Tests...');

        setTimeout(function () {
          try {
            runner.run();
          } catch (error) {
            console.error('Tests are not valid:');
            console.error(error);
          }
        }, 3500);
      }
    }
  );
}

startServer().catch(function (error) {
  console.error('Startup error:', error.message);
  process.exit(1);
});