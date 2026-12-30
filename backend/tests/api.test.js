const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

async function connectTestDB() {
  if (process.env.TEST_MONGO_URI) {
    await mongoose.connect(process.env.TEST_MONGO_URI, { dbName: 'clientflow_test' });
    return { close: () => mongoose.disconnect() };
  }
  let MongoMemoryServer;
  try {
    ({ MongoMemoryServer } = require('mongodb-memory-server-core'));
  } catch {
    throw new Error('Set TEST_MONGO_URI or install mongodb-memory-server-core to run integration tests');
  }
  const mongod = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1' } });
  await mongoose.connect(mongod.getUri('clientflow_test'));
  return {
    close: async () => {
      await mongoose.disconnect();
      await mongod.stop();
    },
  };
}

test('ClientFlow API integration tests', async (t) => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const db = await connectTestDB();
  const app = require('../server');
  const User = require('../models/User');
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await db.close();
  });

  const password = randomBytes(16).toString('hex');
  const passwordHash = await bcrypt.hash(password, 10);
  const adminUser = await User.create({ name: 'Admin Demo', email: 'admin@example.test', passwordHash, role: 'admin' });
  const managerUser = await User.create({ name: 'Manager Demo', email: 'manager@example.test', passwordHash, role: 'manager' });

  async function api(path, token, body, expected = 200, method = body ? 'POST' : 'GET') {
    const res = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    assert.equal(res.status, expected, `${method} ${path} returned ${res.status}, expected ${expected}`);
    return res.json();
  }

  const login = async (email, pw = password) => (await api('/auth/login', null, { email, password: pw })).token;

  await t.test('auth enforces employee role on public register and supports password change', async () => {
    const emp1 = await api('/auth/register', null, {
      name: 'Emp One',
      email: 'emp1@example.test',
      password,
      role: 'admin',
    }, 201);
    assert.equal(emp1.role, 'employee');

    await api('/auth/register', null, { name: 'Dup', email: 'emp1@example.test', password }, 400);
    await api('/auth/login', null, { email: 'emp1@example.test', password: 'wrong' }, 401);

    const newPassword = randomBytes(16).toString('hex');
    await api('/auth/change-password', emp1.token, { currentPassword: 'wrong', newPassword }, 400, 'PUT');
    await api('/auth/change-password', emp1.token, { currentPassword: password, newPassword }, 200, 'PUT');
    const relogin = await login('emp1@example.test', newPassword);
    assert.ok(relogin);
    await api('/auth/change-password', relogin, { currentPassword: newPassword, newPassword: password }, 200, 'PUT');
  });

  await t.test('tasks enforce role scoping, comments require auth, and deletes work on Mongoose 8', async () => {
    const admin = await login(adminUser.email);
    const manager = await login(managerUser.email);
    const emp1 = await login('emp1@example.test');
    const emp2Res = await api('/auth/register', null, { name: 'Emp Two', email: 'emp2@example.test', password }, 201);
    const emp2 = emp2Res.token;

    // Unauthenticated requests blocked
    await api('/tasks', null, undefined, 401);

    // Manager creates task assigned to emp1
    const task = await api('/tasks', manager, {
      title: 'Client brief review',
      priority: 'high',
      deadline: new Date(Date.now() - 86400000).toISOString(),
      assigneeId: (await api('/auth/me', emp1))._id,
    }, 201);

    // Comment route rejects anonymous access
    await api(`/tasks/${task._id}/comments`, null, { content: 'Anon' }, 401);

    // emp2 cannot read emp1's task even with ?assignee= filter
    const emp2List = await api(`/tasks?assignee=${task.assigneeId._id}`, emp2);
    assert.equal(emp2List.length, 0);
    await api(`/tasks/${task._id}`, emp2, undefined, 403);
    await api(`/tasks/${task._id}/comments`, emp2, { content: 'Blocked' }, 403);

    // emp1 can update status and comment (and manager gets notified)
    const updated = await api(`/tasks/${task._id}`, emp1, { status: 'completed' }, 200, 'PUT');
    assert.equal(updated.status, 'completed');
    const comment = await api(`/tasks/${task._id}/comments`, emp1, { content: 'Done!' }, 201);
    const mgrNotifs = await api('/notifications', manager);
    assert.ok(mgrNotifs.some((n) => n.message.includes('New comment')));
    await api('/notifications', manager, undefined, 200, 'PUT');
    await api(`/tasks/comments/${comment._id}`, emp2, undefined, 403, 'DELETE');
    await api(`/tasks/comments/${comment._id}`, emp1, undefined, 200, 'DELETE');

    // emp1 can create and delete own personal task, cannot assign to others
    await api('/tasks', emp1, { title: 'Spoof', assigneeId: adminUser.id }, 403);
    const personal = await api('/tasks', emp1, { title: 'Focus prep', priority: 'low' }, 201);
    await api(`/tasks/${personal._id}`, emp1, undefined, 200, 'DELETE');

    // Manager & employee dashboards succeed (verifies ObjectId aggregation fix)
    const mgrDash = await api('/dashboard/manager', manager);
    assert.equal(mgrDash.stats.completedTasks, 1);
    const empDash = await api('/dashboard/employee', emp1);
    assert.equal(empDash.stats.completedTasks, 1);
    await api('/dashboard/manager', emp1, undefined, 403);

    // Cleanup via admin
    await api(`/tasks/${task._id}`, admin, undefined, 200, 'DELETE');
  });

  await t.test('teams and users enforce permissions and self-delete guard', async () => {
    const admin = await login(adminUser.email);
    const emp1 = await login('emp1@example.test');
    const emp1Id = (await api('/auth/me', emp1))._id;

    await api('/users', emp1, undefined, 403);
    await api(`/users/${adminUser.id}`, admin, undefined, 400, 'DELETE');

    const team = await api('/teams', admin, { name: 'Alpha Delivery', managerId: managerUser.id }, 201);
    const added = await api(`/teams/${team._id}/members`, admin, { userId: emp1Id }, 200, 'PUT');
    assert.equal(added.team.members.length, 2);
    await api(`/teams/${team._id}/members`, admin, { userId: emp1Id }, 400, 'PUT');
    const removed = await api(`/teams/${team._id}/members/${emp1Id}`, admin, undefined, 200, 'PUT');
    assert.equal(removed.team.members.length, 1);
    await api(`/teams/${team._id}`, admin, undefined, 200, 'DELETE');
  });
});
