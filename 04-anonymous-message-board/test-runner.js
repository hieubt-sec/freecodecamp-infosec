'use strict';

const analyser = require('./assertion-analyser');
const EventEmitter = require('events').EventEmitter;
const Mocha = require('mocha');
const fs = require('fs');
const path = require('path');

const emitter = new EventEmitter();

let running = false;

emitter.report = null;

emitter.run = function () {
  if (running) return;

  running = true;

  const mocha = new Mocha({
    ui: 'tdd',
    timeout: 120000,
    reporter: 'spec'
  });

  const testDir = path.join(__dirname, 'tests');

  fs.readdirSync(testDir)
    .filter(file => file.endsWith('.js'))
    .forEach(file => {
      mocha.addFile(path.join(testDir, file));
    });

  const tests = [];

  const runner = mocha.run();

  runner.on('test end', function (test) {
    let assertions = [];

    try {
      const body = test.body
        .replace(/\/\/.*\n|\/\*.*\*\//g, '')
        .replace(/\s+/g, ' ');

      assertions = analyser(body);

    } catch (error) {
      console.error('Assertion analyser:', error.message);
    }

    tests.push({
      title: test.title,
      context: test.parent.fullTitle(),
      state: test.state,
      assertions: assertions
    });
  });

  runner.once('end', function () {
    running = false;

    emitter.report = tests;
    emitter.emit('done', tests);

    console.log('Functional test report completed');
  });
};

module.exports = emitter;