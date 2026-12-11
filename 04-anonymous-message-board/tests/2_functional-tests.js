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

  const okRedirect = res => assert.isTrue(res.status === 200 || res.status === 302);

  test('Creating a new thread', async function () {
    const res = await chai.request(server)
      .post(`/api/threads/${board}`)
      .type('form')
      .send({ text: `thread on ${board}`, delete_password: password });
    okRedirect(res);
  });

  test('Viewing the 10 most recent threads with 3 replies each', async function () {
    const res = await chai.request(server).get(`/api/threads/${board}`);
    assert.equal(res.status, 200);
    assert.isArray(res.body);
    assert.isAtMost(res.body.length, 10);

    const thread = res.body[0];
    threadId = thread._id;
    assert.exists(thread._id);
    assert.exists(thread.text);
    assert.exists(thread.created_on);
    assert.exists(thread.bumped_on);
    assert.isArray(thread.replies);
    assert.isAtMost(thread.replies.length, 3);
    assert.notExists(thread.delete_password);
    assert.notExists(thread.reported);
  });

  test('Deleting a thread with the incorrect password', async function () {
    const created = await chai.request(server)
      .post(`/api/threads/${board}`)
      .type('form')
      .send({ text: 'thread to delete', delete_password: password });
    okRedirect(created);

    const list = await chai.request(server).get(`/api/threads/${board}`);
    const target = list.body.find(t => t.text === 'thread to delete');

    const res = await chai.request(server)
      .delete(`/api/threads/${board}`)
      .type('form')
      .send({ thread_id: target._id, delete_password: 'wrong-password' });
    assert.equal(res.text, 'incorrect password');
  });

  test('Deleting a thread with the correct password', async function () {
    const list = await chai.request(server).get(`/api/threads/${board}`);
    const target = list.body.find(t => t.text === 'thread to delete');

    const res = await chai.request(server)
      .delete(`/api/threads/${board}`)
      .type('form')
      .send({ thread_id: target._id, delete_password: password });
    assert.equal(res.text, 'success');
  });

  test('Reporting a thread', async function () {
    const res = await chai.request(server)
      .put(`/api/threads/${board}`)
      .type('form')
      .send({ thread_id: threadId });
    assert.equal(res.text, 'reported');
  });

  test('Creating a new reply', async function () {
    const res = await chai.request(server)
      .post(`/api/replies/${board}`)
      .type('form')
      .send({ thread_id: threadId, text: 'a reply', delete_password: password });
    okRedirect(res);
  });

  test('Viewing a single thread with all replies', async function () {
    const res = await chai.request(server)
      .get(`/api/replies/${board}`)
      .query({ thread_id: threadId });
    assert.equal(res.status, 200);
    assert.exists(res.body._id);
    assert.exists(res.body.text);
    assert.exists(res.body.created_on);
    assert.exists(res.body.bumped_on);
    assert.isArray(res.body.replies);
    assert.isAtLeast(res.body.replies.length, 1);

    const reply = res.body.replies[0];
    replyId = reply._id;
    assert.exists(reply.text);
    assert.exists(reply.created_on);
    assert.notExists(reply.delete_password);
    assert.notExists(reply.reported);
  });

  test('Deleting a reply with the incorrect password', async function () {
    const res = await chai.request(server)
      .delete(`/api/replies/${board}`)
      .type('form')
      .send({ thread_id: threadId, reply_id: replyId, delete_password: 'wrong-password' });
    assert.equal(res.text, 'incorrect password');
  });

  test('Deleting a reply with the correct password', async function () {
    const res = await chai.request(server)
      .delete(`/api/replies/${board}`)
      .type('form')
      .send({ thread_id: threadId, reply_id: replyId, delete_password: password });
    assert.equal(res.text, 'success');
  });

  test('Reporting a reply', async function () {
    const res = await chai.request(server)
      .put(`/api/replies/${board}`)
      .type('form')
      .send({ thread_id: threadId, reply_id: replyId });
    assert.equal(res.text, 'reported');
  });
});
