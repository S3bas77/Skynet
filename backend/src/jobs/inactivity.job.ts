import prisma from '../config/database';
import { logAction } from '../services/audit.service';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Runs the inactivity job:
 * - Deactivates users with no activity for 90+ days (status: active -> deactivated)
 * - Marks users pending deletion after 180+ days since deactivation (deactivated -> pending_deletion)
 */
export async function runInactivityJob(): Promise<{ deactivated: number; pendingDeletion: number }> {
  const now = new Date();
  const deactivateBefore = new Date(now.getTime() - 90 * MS_PER_DAY);
  const pendingDeletionBefore = new Date(now.getTime() - 180 * MS_PER_DAY);

  try {
    // Find candidates to deactivate
    const toDeactivate = await prisma.user.findMany({
      where: {
        status: 'active',
        lastActivityAt: { lte: deactivateBefore },
        deletedAt: null,
      },
      select: { id: true, status: true },
    });

    // Find candidates to mark pending deletion (already deactivated)
    const toPending = await prisma.user.findMany({
      where: {
        status: 'deactivated',
        deactivatedAt: { lte: pendingDeletionBefore },
        deletedAt: null,
      },
      select: { id: true, status: true },
    });

    const ops: Promise<unknown>[] = [];

    const nowIso = now;

    for (const u of toDeactivate) {
      ops.push(
        prisma.user.update({ where: { id: u.id }, data: { status: 'deactivated', deactivatedAt: nowIso } })
      );
      ops.push(
        prisma.auditLog.create({
          data: {
            actorUserId: null,
            targetType: 'User',
            targetId: u.id,
            actionType: 'UPDATE',
            detailsJson: {
              event: 'deactivate_due_to_inactivity',
              previousStatus: u.status,
              newStatus: 'deactivated',
            },
          },
        })
      );
    }

    for (const u of toPending) {
      ops.push(
        prisma.user.update({ where: { id: u.id }, data: { status: 'pending_deletion', deletedAt: nowIso } })
      );
      ops.push(
        prisma.auditLog.create({
          data: {
            actorUserId: null,
            targetType: 'User',
            targetId: u.id,
            actionType: 'UPDATE',
            detailsJson: {
              event: 'mark_pending_deletion_due_to_inactivity',
              previousStatus: u.status,
              newStatus: 'pending_deletion',
            },
          },
        })
      );
    }

    if (ops.length > 0) {
      // Execute all ops in a single transaction to keep audit in sync with updates.
      await prisma.$transaction(ops as any[]);
    }

    return { deactivated: toDeactivate.length, pendingDeletion: toPending.length };
  } catch (err) {
    console.error('Inactivity job failed:', err);
    try {
      await logAction({ actorUserId: null, actionType: 'UPDATE', targetType: 'Job', targetId: 'inactivity', details: { error: String(err) } });
    } catch (e) {
      // best effort
    }
    return { deactivated: 0, pendingDeletion: 0 };
  }
}

/**
 * Schedule the inactivity job to run periodically.
 * By default runs once every 24 hours. Returns the interval id.
 */
export function scheduleInactivityJob(intervalMs = 24 * MS_PER_DAY): NodeJS.Timeout {
  // Run once at startup, then at the configured interval.
  runInactivityJob().catch((err) => console.error('Inactivity job initial run failed:', err));
  const id = setInterval(() => {
    runInactivityJob().catch((err) => console.error('Inactivity job failed:', err));
  }, intervalMs);
  return id;
}

export default runInactivityJob;
