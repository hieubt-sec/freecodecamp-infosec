'use strict';

const mongoose = require('mongoose');
const crypto = require('crypto');

const stockSchema = new mongoose.Schema({
  symbol: {
    type: String,
    required: true,
    unique: true
  },
  likedBy: {
    type: [String],
    default: []
  }
});

const Stock = mongoose.model('Stock', stockSchema);

const API_URL =
  'https://stock-price-checker-proxy.freecodecamp.rocks';

function hashIP(ip) {
  return crypto
    .createHmac('sha256', process.env.IP_HASH_SECRET)
    .update(ip)
    .digest('hex');
}

async function getStockPrice(symbol) {
  // Primary API: freeCodeCamp
  try {
    const response = await fetch(
      `${API_URL}/v1/stock/${encodeURIComponent(symbol)}/quote`,
      {
        signal: AbortSignal.timeout(10000)
      }
    );

    if (response.ok) {
      const data = await response.json();

      if (
        Number.isFinite(data.latestPrice) &&
        data.latestPrice > 0
      ) {
        return data.latestPrice;
      }
    }
  } catch (error) {
    console.warn('FCC API:', error.message);
  }

  // Fallback API: Finnhub
  if (process.env.FINNHUB_API_KEY) {
    try {
      const response = await fetch(
        `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}`,
        {
          headers: {
            'X-Finnhub-Token': process.env.FINNHUB_API_KEY
          },
          signal: AbortSignal.timeout(10000)
        }
      );

      if (response.ok) {
        const data = await response.json();

        if (Number.isFinite(data.c) && data.c > 0) {
          return data.c;
        }
      }
    } catch (error) {
      console.warn('Finnhub API:', error.message);
    }
  }

  throw new Error(`Stock price unavailable: ${symbol}`);
}

async function getStockData(symbol, like, ipHash) {
  const price = await getStockPrice(symbol);

  const update = {
    $setOnInsert: { symbol }
  };

  if (like) {
    update.$addToSet = { likedBy: ipHash };
  }

  let stock;

  try {
    stock = await Stock.findOneAndUpdate(
      { symbol },
      update,
      {
        upsert: true,
        returnDocument: 'after',
        setDefaultsOnInsert: false
      }
    );
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    stock = await Stock.findOneAndUpdate(
      { symbol },
      update,
      {
        returnDocument: 'after'
      }
    );
  }

  return {
    stock: symbol,
    price: price,
    likes: (stock.likedBy || []).length
  };
}

module.exports = function (app) {
  app.route('/api/stock-prices')
    .get(async function (req, res) {
      try {
        const input = req.query.stock;

        if (!input) {
          return res.status(400).json({
            error: 'Stock symbol is required'
          });
        }

        const symbols = Array.isArray(input)
          ? input
          : [input];

        if (
          symbols.length < 1 ||
          symbols.length > 2 ||
          symbols.some(symbol =>
            typeof symbol !== 'string' ||
            !/^[A-Za-z0-9.-]{1,15}$/.test(symbol)
          )
        ) {
          return res.status(400).json({
            error: 'Invalid stock symbol'
          });
        }

        const like =
          req.query.like === 'true' ||
          req.query.like === true;

        const ipHash = hashIP(req.ip);

        const stocks = await Promise.all(
          symbols.map(symbol =>
            getStockData(
              symbol.toUpperCase(),
              like,
              ipHash
            )
          )
        );

        if (stocks.length === 1) {
          return res.json({
            stockData: stocks[0]
          });
        }

        const [first, second] = stocks;

        return res.json({
          stockData: [
            {
              stock: first.stock,
              price: first.price,
              rel_likes: first.likes - second.likes
            },
            {
              stock: second.stock,
              price: second.price,
              rel_likes: second.likes - first.likes
            }
          ]
        });

      } catch (error) {
        console.error('Stock API error:', error.message);

        return res.status(502).json({
          error: 'Unable to retrieve stock data'
        });
      }
    });
};