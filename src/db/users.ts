import { pgDb } from './index.ts';
import { users } from './schema.ts';
import { UserRole } from '../../server/types/index.ts';

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  fullName?: string;
  mobile?: string;
  mandalId?: string;
  role?: UserRole;
  avatarUrl?: string;
}) {
  try {
    const now = new Date().toISOString();
    const result = await pgDb
      .insert(users)
      .values({
        id: params.uid,
        uid: params.uid,
        email: params.email.toLowerCase().trim(),
        fullName: params.fullName || params.email.split('@')[0],
        name: params.fullName || params.email.split('@')[0],
        mobile: params.mobile || '9822000000',
        role: params.role || UserRole.MEMBER,
        mandalId: params.mandalId || 'mandal-navdurga-001',
        isActive: true,
        googleId: params.uid,
        avatarUrl: params.avatarUrl,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: params.email.toLowerCase().trim(),
          ...(params.fullName ? { fullName: params.fullName, name: params.fullName } : {}),
          ...(params.avatarUrl ? { avatarUrl: params.avatarUrl } : {}),
          updatedAt: now,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}
