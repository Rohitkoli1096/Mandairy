import { db } from '../config/db.ts';
import { UserRole } from '../types/index.ts';

export interface LogAuditParams {
  mandalId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  entity: string;
  entityId?: string;
  details: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
}

export async function logAudit(params: LogAuditParams) {
  try {
    const log = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      mandalId: params.mandalId,
      userId: params.userId,
      userName: params.userName,
      userRole: params.userRole,
      action: params.action,
      entityType: params.entity,
      entity: params.entity,
      entityId: params.entityId,
      details: params.details,
      timestamp: new Date().toISOString(),
    };
    await db.auditLogs.create(log);
    return log;
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}
