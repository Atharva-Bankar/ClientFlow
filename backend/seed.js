// Safe, non-destructive fictional seed script.
// Never deletes or drops existing collections.
// Usage: SEED_DEMO=true DEMO_PASSWORD="YourTempPassword123!" node seed.js
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const User = require('./models/User');
const Team = require('./models/Team');
const Task = require('./models/Task');

async function seed() {
  if (process.env.SEED_DEMO !== 'true') {
    throw new Error('Set SEED_DEMO=true to confirm inserting fictional demo records');
  }
  const password = process.env.DEMO_PASSWORD;
  if (!password || password.length < 12) {
    throw new Error('Set DEMO_PASSWORD (at least 12 characters)');
  }

  await connectDB();
  const passwordHash = await bcrypt.hash(password, 10);

  async function ensureUser(name, email, role) {
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email, passwordHash, role });
      console.log(`Created ${role}: ${email}`);
    } else {
      console.log(`Already exists: ${email}`);
    }
    return user;
  }

  const admin = await ensureUser('Morgan Admin', 'admin@clientflow.test', 'admin');
  const manager = await ensureUser('Robin Manager', 'manager@clientflow.test', 'manager');
  const employee = await ensureUser('Alex Member', 'employee@clientflow.test', 'employee');

  let team = await Team.findOne({ name: 'Client Delivery' });
  if (!team) {
    team = await Team.create({
      name: 'Client Delivery',
      managerId: manager._id,
      members: [manager._id, employee._id],
    });
    console.log('Created team: Client Delivery');
  }

  const existingTasks = await Task.countDocuments({ teamId: team._id });
  if (existingTasks === 0) {
    const day = 86400000;
    await Task.create([
      {
        title: 'Prepare client onboarding deck',
        description: 'Finalize kickoff slides and project timeline.',
        priority: 'high',
        status: 'inProgress',
        deadline: new Date(Date.now() + day),
        assigneeId: employee._id,
        creatorId: manager._id,
        teamId: team._id,
      },
      {
        title: 'Review weekly milestone checklist',
        description: 'Confirm deliverables with the engineering team.',
        priority: 'medium',
        status: 'todo',
        deadline: new Date(Date.now() + 2 * day),
        assigneeId: employee._id,
        creatorId: admin._id,
        teamId: team._id,
      },
      {
        title: 'Send kickoff summary notes',
        description: 'Share action items and owner list after discovery call.',
        priority: 'low',
        status: 'completed',
        deadline: new Date(Date.now() - day),
        assigneeId: employee._id,
        creatorId: manager._id,
        teamId: team._id,
      },
    ]);
    console.log('Created 3 fictional tasks');
  }

  await mongoose.disconnect();
  console.log('Seed complete.');
}

seed().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
