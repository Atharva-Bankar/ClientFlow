// Safe disposable in-memory demo launcher for ClientFlow.
// Never loads .env or touches any live MongoDB database.
const { randomBytes } = require('node:crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

async function start(password, port = 5000) {
  if (!password || password.length < 12) throw new Error('Set DEMO_PASSWORD (at least 12 characters)');
  const { MongoMemoryServer } = require('mongodb-memory-server-core');
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.SERVE_UI = 'true';
  const mongod = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1' } });
  await mongoose.connect(mongod.getUri('clientflow_demo'));

  const User = require('./models/User');
  const Team = require('./models/Team');
  const Task = require('./models/Task');
  const Notification = require('./models/Notification');

  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await User.create({ name: 'Morgan Admin', email: 'admin@clientflow.test', passwordHash, role: 'admin' });
  const manager = await User.create({ name: 'Robin Manager', email: 'manager@clientflow.test', passwordHash, role: 'manager' });
  const employee = await User.create({ name: 'Alex Member', email: 'employee@clientflow.test', passwordHash, role: 'employee' });

  const team = await Team.create({ name: 'Client Delivery', managerId: manager._id, members: [manager._id, employee._id] });
  const day = 86400000;
  const tasks = await Task.create([
    { title: 'Prepare client onboarding deck', description: 'Finalize kickoff slides and timeline.', priority: 'high', status: 'inProgress', deadline: new Date(), assigneeId: employee._id, creatorId: manager._id, teamId: team._id },
    { title: 'Review weekly milestone checklist', description: 'Confirm deliverables with engineering.', priority: 'medium', status: 'todo', deadline: new Date(Date.now() + day), assigneeId: employee._id, creatorId: admin._id, teamId: team._id },
    { title: 'Send kickoff summary notes', description: 'Share owners and action items.', priority: 'low', status: 'completed', deadline: new Date(Date.now() - day), assigneeId: employee._id, creatorId: manager._id, teamId: team._id },
    { title: 'Audit Q4 invoice drafts', description: 'Check hours logged for design sprint.', priority: 'high', status: 'todo', deadline: new Date(Date.now() - 2 * day), assigneeId: manager._id, creatorId: admin._id, teamId: team._id },
  ]);
  await Notification.create({ userId: admin._id, message: 'Welcome to the ClientFlow disposable demo!', relatedTaskId: tasks[0]._id });

  const app = require('./server');
  const server = await new Promise((resolve) => {
    const s = app.listen(port, '127.0.0.1', () => resolve(s));
  });
  async function close() {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongod.stop();
  }
  return { server, base: `http://127.0.0.1:${server.address().port}`, close };
}

if (require.main === module) {
  start(process.env.DEMO_PASSWORD, Number(process.env.PORT || 5000)).then(({ base, close }) => {
    console.log(`ClientFlow disposable demo: ${base} — press Ctrl+C to stop`);
    process.once('SIGINT', close);
    process.once('SIGTERM', close);
  }).catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}

module.exports = start;
