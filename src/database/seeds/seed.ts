import { DataSource } from 'typeorm';
import { AppDataSource } from '../data-source';
import { User } from '../../users/entities/user.entity';
import { UserRole } from '../../common/enums/role.enum';
import * as bcrypt from 'bcrypt';

async function seed() {
  await AppDataSource.initialize();

  const userRepository = AppDataSource.getRepository(User);

  // Check if users already exist
  const existingUsers = await userRepository.count();
  if (existingUsers > 0) {
    console.log('Users already exist, skipping seed...');
    await AppDataSource.destroy();
    return;
  }

  // Create sample users
  const users = [
    {
      email: 'user@example.com',
      password: await bcrypt.hash('password123', 10),
      name: 'John User',
      role: UserRole.USER,
    },
    {
      email: 'teama@example.com',
      password: await bcrypt.hash('password123', 10),
      name: 'Team A Member',
      role: UserRole.TEAM_A,
    },
    {
      email: 'teamb@example.com',
      password: await bcrypt.hash('password123', 10),
      name: 'Team B Member',
      role: UserRole.TEAM_B,
    },
  ];

  for (const userData of users) {
    const user = userRepository.create(userData);
    await userRepository.save(user);
    console.log(`Created user: ${user.email} (${user.role})`);
  }

  console.log('Seed completed successfully!');
  await AppDataSource.destroy();
}

seed().catch((error) => {
  console.error('Error seeding database:', error);
  process.exit(1);
});

