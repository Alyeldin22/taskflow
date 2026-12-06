import type { PrismaClient, User } from '@prisma/client';

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
}

export class UserRepository {
  constructor(private readonly db: PrismaClient) {}

  findById(id: string): Promise<User | null> {
    return this.db.user.findUnique({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.db.user.findUnique({ where: { email } });
  }

  create(data: CreateUserData): Promise<User> {
    return this.db.user.create({ data });
  }

  update(id: string, data: { name?: string; avatarUrl?: string | null }): Promise<User> {
    return this.db.user.update({ where: { id }, data });
  }
}
