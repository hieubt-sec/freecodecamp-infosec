'use strict';

const mongoose = require('mongoose');

// ------------------------------------------------------------------
// Kết nối database: dùng biến môi trường DB (MongoDB Atlas),
// nếu chưa có thì tự chạy MongoDB in-memory để chạy thử / demo.
// ------------------------------------------------------------------
let connectPromise = null;

function connectDB() {
  if (connectPromise) return connectPromise;
  connectPromise = (async () => {
    let uri = process.env.DB;
    if (!uri) {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      uri = mongod.getUri();
    }
    await mongoose.connect(uri);
    console.log('Connected to MongoDB');
  })();
  return connectPromise;
}

connectDB().catch(err => console.error('DB connection error:', err));

// ------------------------------------------------------------------
// Models
// ------------------------------------------------------------------
const replySchema = new mongoose.Schema({
  text: { type: String, required: true },
  delete_password: { type: String, required: true },
  created_on: { type: Date, default: Date.now },
  reported: { type: Boolean, default: false }
});

const threadSchema = new mongoose.Schema({
  board: { type: String, required: true },
  text: { type: String, required: true },
  delete_password: { type: String, required: true },
  created_on: { type: Date, default: Date.now },
  bumped_on: { type: Date, default: Date.now },
  reported: { type: Boolean, default: false },
  replies: [replySchema]
});

const Thread = mongoose.models.Thread || mongoose.model('Thread', threadSchema);

const publicReply = reply => ({
  _id: reply._id,
  text: reply.text,
  created_on: reply.created_on
});

const publicThread = thread => ({
  _id: thread._id,
  text: thread.text,
  created_on: thread.created_on,
  bumped_on: thread.bumped_on,
  replycount: thread.replies.length,
  replies: thread.replies.slice(-3).map(publicReply)
});

module.exports = function (app) {

  app.route('/api/threads/:board')
    // Tạo thread mới
    .post(async (req, res, next) => {
      try {
        const { board } = req.params;
        const { text, delete_password } = req.body;
        const now = new Date();
        const thread = new Thread({
          board,
          text,
          delete_password,
          created_on: now,
          bumped_on: now,
          reported: false,
          replies: []
        });
        await thread.save();
        res.redirect(`/b/${board}`);
      } catch (err) {
        next(err);
      }
    })
    // 10 thread mới nhất, mỗi thread 3 reply gần nhất
    .get(async (req, res, next) => {
      try {
        const threads = await Thread.find({ board: req.params.board })
          .sort({ bumped_on: -1 })
          .limit(10)
          .lean();
        res.json(threads.map(publicThread));
      } catch (err) {
        next(err);
      }
    })
    // Xoá thread nếu đúng mật khẩu
    .delete(async (req, res, next) => {
      try {
        const { thread_id, delete_password } = req.body;
        const thread = await Thread.findById(thread_id);
        if (!thread || thread.delete_password !== delete_password) {
          return res.send('incorrect password');
        }
        await Thread.deleteOne({ _id: thread._id });
        res.send('success');
      } catch (err) {
        res.send('incorrect password');
      }
    })
    // Báo cáo thread
    .put(async (req, res, next) => {
      try {
        const { thread_id } = req.body;
        await Thread.findByIdAndUpdate(thread_id, { reported: true });
        res.send('reported');
      } catch (err) {
        res.send('reported');
      }
    });

  app.route('/api/replies/:board')
    // Thêm reply
    .post(async (req, res, next) => {
      try {
        const { board } = req.params;
        const { thread_id, text, delete_password } = req.body;
        const thread = await Thread.findById(thread_id);
        if (!thread) return res.send('error');
        const now = new Date();

thread.replies.push({
  text,
  delete_password,
  created_on: now,
  reported: false
});

thread.bumped_on = now;
        await thread.save();
        res.redirect(`/b/${board}/${thread_id}`);
      } catch (err) {
        next(err);
      }
    })
    // Xem 1 thread đầy đủ reply
    .get(async (req, res, next) => {
      try {
        const thread = await Thread.findById(req.query.thread_id).lean();
        if (!thread) return res.status(404).send('thread not found');
        res.json({
          _id: thread._id,
          text: thread.text,
          created_on: thread.created_on,
          bumped_on: thread.bumped_on,
          replies: thread.replies.map(publicReply)
        });
      } catch (err) {
        next(err);
      }
    })
    // Xoá reply nếu đúng mật khẩu -> đổi text thành [deleted]
    .delete(async (req, res) => {
      try {
        const { thread_id, reply_id, delete_password } = req.body;
        const thread = await Thread.findById(thread_id);
        const reply = thread && thread.replies.id(reply_id);
        if (!reply || reply.delete_password !== delete_password) {
          return res.send('incorrect password');
        }
        reply.text = '[deleted]';
        await thread.save();
        res.send('success');
      } catch (err) {
        res.send('incorrect password');
      }
    })
    // Báo cáo reply
    .put(async (req, res) => {
      try {
        const { thread_id, reply_id } = req.body;
        const thread = await Thread.findById(thread_id);
        const reply = thread && thread.replies.id(reply_id);
        if (reply) {
          reply.reported = true;
          await thread.save();
        }
        res.send('reported');
      } catch (err) {
        res.send('reported');
      }
    });

};
