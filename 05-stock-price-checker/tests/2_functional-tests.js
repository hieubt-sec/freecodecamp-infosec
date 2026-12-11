'use strict';

const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function () {
  this.timeout(30000);

  let initialLikes;
  let likedCount;

  // Test 1: Viewing one stock
  test('Viewing one stock', async function () {
    const res = await chai.request(server)
      .get('/api/stock-prices')
      .query({ stock: 'GOOG' });

    assert.equal(res.status, 200);
    assert.property(res.body, 'stockData');

    const data = res.body.stockData;

    assert.equal(data.stock, 'GOOG');
    assert.isNumber(data.price);
    assert.isNumber(data.likes);

    initialLikes = data.likes;
  });

  // Test 2: Viewing one stock and liking it
  test('Viewing one stock and liking it', async function () {
    const res = await chai.request(server)
      .get('/api/stock-prices')
      .query({
        stock: 'GOOG',
        like: true
      });

    assert.equal(res.status, 200);
    assert.property(res.body, 'stockData');

    const data = res.body.stockData;

    assert.equal(data.stock, 'GOOG');
    assert.isNumber(data.price);
    assert.isNumber(data.likes);

    assert.include(
      [initialLikes, initialLikes + 1],
      data.likes
    );

    assert.isAtLeast(data.likes, 1);

    likedCount = data.likes;
  });

  // Test 3: Viewing the same stock and liking it again
  test('Viewing the same stock and liking it again',
    async function () {
      const res = await chai.request(server)
        .get('/api/stock-prices')
        .query({
          stock: 'GOOG',
          like: true
        });

      assert.equal(res.status, 200);
      assert.property(res.body, 'stockData');

      const data = res.body.stockData;

      assert.equal(data.stock, 'GOOG');
      assert.isNumber(data.price);
      assert.isNumber(data.likes);
      assert.equal(data.likes, likedCount);
    }
  );

  // Test 4: Viewing two stocks
  test('Viewing two stocks', async function () {
    const res = await chai.request(server)
      .get('/api/stock-prices?stock=GOOG&stock=AAPL');

    assert.equal(res.status, 200);
    assert.property(res.body, 'stockData');

    const data = res.body.stockData;

    assert.isArray(data);
    assert.lengthOf(data, 2);

    assert.equal(data[0].stock, 'GOOG');
    assert.equal(data[1].stock, 'AAPL');

    data.forEach(function (stock) {
      assert.isNumber(stock.price);
      assert.isNumber(stock.rel_likes);
      assert.notProperty(stock, 'likes');
    });

    assert.equal(
      data[0].rel_likes + data[1].rel_likes,
      0
    );
  });

  // Test 5: Viewing two stocks and liking them
  test('Viewing two stocks and liking them',
    async function () {
      const res = await chai.request(server)
        .get(
          '/api/stock-prices?stock=GOOG&stock=AAPL&like=true'
        );

      assert.equal(res.status, 200);
      assert.property(res.body, 'stockData');

      const data = res.body.stockData;

      assert.isArray(data);
      assert.lengthOf(data, 2);

      assert.equal(data[0].stock, 'GOOG');
      assert.equal(data[1].stock, 'AAPL');

      data.forEach(function (stock) {
        assert.isNumber(stock.price);
        assert.isNumber(stock.rel_likes);
        assert.notProperty(stock, 'likes');
      });

      const first = await chai.request(server)
        .get('/api/stock-prices?stock=GOOG');

      const second = await chai.request(server)
        .get('/api/stock-prices?stock=AAPL');

      assert.isAtLeast(first.body.stockData.likes, 1);
      assert.isAtLeast(second.body.stockData.likes, 1);

      const difference =
        first.body.stockData.likes -
        second.body.stockData.likes;

      assert.equal(data[0].rel_likes, difference);
      assert.equal(data[1].rel_likes, -difference);
    }
  );
});
