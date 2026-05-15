import prisma from '../config/database';
import { logAction } from '../services/audit.service';
import { toUTC, formatTimestamp, getCurrentTime } from '../utils/timezone';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DEFAULT_BATCH_SIZE = 1000;

type InactivityResult = {
  processed: number;
  deactivated: number;
  pendingDeletion: number;
  errors: number;
  durationMs: number;
  startedAt: string;
  finishedAt: string;
};

/**
 * Runs the inactivity job with batching, timezone integration and metrics.
 * - Deactivates users with no activity for 90+ days (status: active -> deactivated)
 * - Marks users pending deletion after 180+ days since deactivation (deactivated -> pending_deletion)
 */
export async function runInactivityJob(batchSize = DEFAULT_BATCH_SIZE): Promise<InactivityResult> {
  const started = Date.now();
  const startedAt = formatTimestamp(getCurrentTime());

  let processed = 0;
  let deactivated = 0;
  let pendingDeletion = 0;
  let errors = 0;

  // compute cutoffs using UTC Date objects (relative arithmetic), but prefer timezone utils for timestamps/logs
  const nowTs = Date.now();
  const deactivateBefore = new Date(nowTs - 90 * MS_PER_DAY);
  const pendingDeletionBefore = new Date(nowTs - 180 * MS_PER_DAY);

  // helper to process batches for a given finder function
  const processBatches = async (
    findParamsBase: any,
    buildOpsForUser: (u: { id: string; status?: string }) => Array<Promise<unknown>>
  ) => {
    let lastId: string | null = null;
    while (true) {
      const where = { ...findParamsBase };
      const findParams: any = {
        where,
        select: { id: true, status: true },
        orderBy: { id: 'asc' as const },
        take: batchSize,
      };
      if (lastId) {
        findParams.cursor = { id: lastId };
        findParams.skip = 1;
      }

      const batch = await prisma.user.findMany(findParams);
      if (!batch || batch.length === 0) break;

      const ops: Promise<unknown>[] = [];
      for (const u of batch) {
        processed += 1;
        try {
          ops.push(...buildOpsForUser(u));
        } catch (e) {
          errors += 1;
          console.error('Failed preparing ops for user', u.id, e);
        }
        lastId = u.id;
      }

      if (ops.length > 0) {
        try {
          await prisma.$transaction(ops as any[]);
        } catch (e) {
          errors += 1;
          console.error('Transaction failed for inactivity batch:', e);
            try {
            await logAction({ actionType: 'UPDATE', targetType: 'Job', targetId: 'inactivity', details: { error: String(e) } });
          } catch (le) {
            // best effort
          }
        }
      }

      if (batch.length < batchSize) break; // finished
    }
  };

  try {
    // Deactivate: status 'active' with fallback lastActivityAt || createdAt
    const deactivateWhere = {
      status: 'active',
      deletedAt: null,
      OR: [
        { lastActivityAt: { lte: deactivateBefore } },
        {
          AND: [{ lastActivityAt: null }, { createdAt: { lte: deactivateBefore } }],
        },
      ],
    };

    await processBatches(deactivateWhere, (u) => {
      deactivated += 1;
      const nowIso = toUTC(getCurrentTime());
      return [
        prisma.user.update({ where: { id: u.id }, data: { status: 'deactivated', deactivatedAt: nowIso } }),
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
        }),
      ];
    });

    // Pending deletion: status 'deactivated' with fallback deactivatedAt || createdAt
    const pendingWhere = {
      status: 'deactivated',
      deletedAt: null,
      OR: [
        { deactivatedAt: { lte: pendingDeletionBefore } },
        {
          AND: [{ deactivatedAt: null }, { createdAt: { lte: pendingDeletionBefore } }],
        },
      ],
    };

    await processBatches(pendingWhere, (u) => {
      pendingDeletion += 1;
      const nowIso = toUTC(getCurrentTime());
      return [
        prisma.user.update({ where: { id: u.id }, data: { status: 'pending_deletion', deletedAt: nowIso } }),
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
        }),
      ];
    });
  } catch (err) {
    errors += 1;
    console.error('Inactivity job failed:', err);
    try {
      await logAction({ actionType: 'UPDATE', targetType: 'Job', targetId: 'inactivity', details: { error: String(err) } });
    } catch (e) {
      // best effort
    }
  }

  const finished = Date.now();
  const finishedAt = formatTimestamp(getCurrentTime());
  const durationMs = finished - started;

  return {
    processed,
    deactivated,
    pendingDeletion,
    errors,
    durationMs,
    startedAt,
    finishedAt,
  };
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
