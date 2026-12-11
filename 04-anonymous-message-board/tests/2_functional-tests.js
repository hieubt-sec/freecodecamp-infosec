'use strict';

const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function () {
  this.timeout(120000);

  const board = `test-board-${Date.now()}`;
  const password = 'secret123';

  let threadId;
  let replyId;

  // Test 1: Creating a new thread
  test('Creating a new thread', async function () {
    const res = await chai.request(server)
      .post(`/api/threads/${board}`)
      .type('form')
      .send({
        text: `thread on ${board}`,
        delete_password: password
      });

    assert.include([200, 302], res.status);

    const list = await chai.request(server)
      .get(`/api/threads/${board}`);

    assert.equal(list.status, 200);
    assert.isArray(list.body);
    assert.isAtLeast(list.body.length, 1);
    assert.equal(list.body[0].text, `thread on ${board}`);
    assert.exists(list.body[0]._id);

    threadId = list.body[0]._id;
  });

  // Test 2: Viewing 10 threads with 3 replies each
  test('Viewing the 10 most recent threads with 3 replies each',
    async function () {

      const res = await chai.request(server)
        .get(`/api/threads/${board}`);

      assert.equal(res.status, 200);
      assert.isArray(res.body);
      assert.isAtLeast(res.body.length, 1);
      assert.isAtMost(res.body.length, 10);

      const thread = res.body[0];

      threadId = thread._id;

      assert.exists(thread._id);
      assert.exists(thread.text);
      assert.exists(thread.created_on);
      assert.exists(thread.bumped_on);
      assert.isArray(thread.replies);
      assert.isAtMost(thread.replies.length, 3);
      assert.notProperty(thread, 'delete_password');
      assert.notProperty(thread, 'reported');
    }
  );

  // Test 3: Deleting a thread with incorrect password
  test('Deleting a thread with the incorrect password',
    async function () {

      const created = await chai.request(server)
        .post(`/api/threads/${board}`)
        .type('form')
        .send({
          text: 'thread to delete',
          delete_password: password
        });

      assert.include([200, 302], created.status);

      const list = await chai.request(server)
        .get(`/api/threads/${board}`);

      const target = list.body.find(
        t => t.text === 'thread to delete'
      );

      assert.exists(target);

      const res = await chai.request(server)
        .delete(`/api/threads/${board}`)
        .type('form')
        .send({
          thread_id: target._id,
          delete_password: 'wrong-password'
        });

      assert.equal(res.status, 200);
      assert.equal(res.text, 'incorrect password');
    }
  );

  // Test 4: Deleting a thread with correct password
  test('Deleting a thread with the correct password',
    async function () {

      const list = await chai.request(server)
        .get(`/api/threads/${board}`);

      const target = list.body.find(
        t => t.text === 'thread to delete'
      );

      assert.exists(target);

      const res = await chai.request(server)
        .delete(`/api/threads/${board}`)
        .type('form')
        .send({
          thread_id: target._id,
          delete_password: password
        });

      assert.equal(res.status, 200);
      assert.equal(res.text, 'success');

      const updated = await chai.request(server)
        .get(`/api/threads/${board}`);

      const deleted = updated.body.find(
        t => t._id === target._id
      );

      assert.notExists(deleted);
    }
  );

  // Test 5: Reporting a thread
  test('Reporting a thread', async function () {
    const res = await chai.request(server)
      .put(`/api/threads/${board}`)
      .type('form')
      .send({
        thread_id: threadId
      });

    assert.equal(res.status, 200);
    assert.equal(res.text, 'reported');
  });

  // Test 6: Creating a new reply
  test('Creating a new reply', async function () {
    const res = await chai.request(server)
      .post(`/api/replies/${board}`)
      .type('form')
      .send({
        thread_id: threadId,
        text: 'a reply',
        delete_password: password
      });

    assert.include([200, 302], res.status);

    const thread = await chai.request(server)
      .get(`/api/replies/${board}`)
      .query({
        thread_id: threadId
      });

    assert.equal(thread.status, 200);
    assert.isArray(thread.body.replies);
    assert.isAtLeast(thread.body.replies.length, 1);

    const reply = thread.body.replies.find(
      r => r.text === 'a reply'
    );

    assert.exists(reply);
    assert.exists(reply._id);
    assert.exists(reply.created_on);

    replyId = reply._id;
  });

  // Test 7: Viewing a single thread with all replies
  test('Viewing a single thread with all replies',
    async function () {

      const res = await chai.request(server)
        .get(`/api/replies/${board}`)
        .query({
          thread_id: threadId
        });

      assert.equal(res.status, 200);
      assert.equal(res.body._id, threadId);
      assert.exists(res.body.text);
      assert.exists(res.body.created_on);
      assert.exists(res.body.bumped_on);
      assert.isArray(res.body.replies);
      assert.isAtLeast(res.body.replies.length, 1);

      assert.notProperty(res.body, 'delete_password');
      assert.notProperty(res.body, 'reported');

      const reply = res.body.replies[0];

      replyId = reply._id;

      assert.exists(reply._id);
      assert.exists(reply.text);
      assert.exists(reply.created_on);
      assert.notProperty(reply, 'delete_password');
      assert.notProperty(reply, 'reported');
    }
  );

  // Test 8: Deleting a reply with incorrect password
  test('Deleting a reply with the incorrect password',
    async function () {

      const res = await chai.request(server)
        .delete(`/api/replies/${board}`)
        .type('form')
        .send({
          thread_id: threadId,
          reply_id: replyId,
          delete_password: 'wrong-password'
        });

      assert.equal(res.status, 200);
      assert.equal(res.text, 'incorrect password');
    }
  );

  // Test 9: Deleting a reply with correct password
  test('Deleting a reply with the correct password',
    async function () {

      const res = await chai.request(server)
        .delete(`/api/replies/${board}`)
        .type('form')
        .send({
          thread_id: threadId,
          reply_id: replyId,
          delete_password: password
        });

      assert.equal(res.status, 200);
      assert.equal(res.text, 'success');

      const thread = await chai.request(server)
        .get(`/api/replies/${board}`)
        .query({
          thread_id: threadId
        });

      const reply = thread.body.replies.find(
        r => r._id === replyId
      );

      assert.exists(reply);
      assert.equal(reply.text, '[deleted]');
    }
  );

  // Test 10: Reporting a reply
  test('Reporting a reply', async function () {
    const res = await chai.request(server)
      .put(`/api/replies/${board}`)
      .type('form')
      .send({
        thread_id: threadId,
        reply_id: replyId
      });

    assert.equal(res.status, 200);
    assert.equal(res.text, 'reported');
  });
});