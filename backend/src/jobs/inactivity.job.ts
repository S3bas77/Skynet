/**
 * Inactivity Job - Scheduled job to manage user status based on activity level
 *
 * Responsibilities:
 * - Mark active users as deactivated after 90+ days of inactivity
 * - Mark deactivated users as pending_deletion after 180+ additional days
 * - Create audit logs for all state transitions
 * - Process users in batches to avoid performance issues
 * - Handle errors gracefully without interrupting the process
 *
 * Timezone: America/La_Paz
 * Reference dates: Uses last_activity_at, fallback to created_at
 */

import { Prisma, Status, User as PrismaUser } from '@prisma/client';
import prisma from '../config/database';
import { toLocal } from '../utils/timezone';

/**
 * Configuration for inactivity evaluation
 */
export interface InactivityJobConfig {
  /** Days of inactivity for active users to be deactivated (default: 90) */
  inactiveDaysForDeactivation: number;
  /** Days of inactivity for deactivated users to be marked pending_deletion (default: 180) */
  inactiveDaysForPendingDeletion: number;
  /** Batch size for processing users (default: 1000) */
  batchSize: number;
  /** System user ID for audit logging (default: null for system job) */
  systemUserId?: string | null;
  /** Enable logging (default: true) */
  enableLogging: boolean;
}

/**
 * Result of the inactivity job execution
 */
export interface InactivityJobResult {
  /** Number of users transitioned to deactivated status */
  deactivated: number;
  /** Number of users transitioned to pending_deletion status */
  pendingDeletion: number;
  /** Number of errors encountered during processing */
  errors: number;
  /** Execution duration in milliseconds */
  durationMs: number;
  /** Detailed error messages */
  errorDetails: string[];
  /** Success flag */
  success: boolean;
}

/**
 * Audit event types for inactivity job
 */
type InactivityAuditEvent = 'auto_deactivate_inactive' | 'auto_pending_deletion_inactive';

/**
 * Calculate days between two dates in America/La_Paz timezone
 */
function calculateDaysDifference(pastDate: Date, referenceDate: Date = new Date()): number {
  const diffMs = referenceDate.getTime() - pastDate.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Determine the reference date for inactivity calculation
 * Falls back to created_at if last_activity_at is NULL
 */
function getReferenceActivityDate(user: PrismaUser): Date {
  return user.lastActivityAt || user.createdAt;
}

/**
 * Create an audit log entry for status changes
 */
async function logStatusChange(
  executor: Prisma.TransactionClient,
  userId: string,
  event: InactivityAuditEvent,
  previousStatus: Status,
  newStatus: Status
): Promise<void> {
  await executor.auditLog.create({
    data: {
      actorUserId: null,
      targetType: 'User',
      targetId: userId,
      actionType: 'UPDATE',
      detailsJson: {
        event,
        previousStatus,
        newStatus,
        automatedJob: true,
        executedAt: new Date().toISOString(),
      },
    },
  });
}

/**
 * Process active users and mark as deactivated if inactive for 90+ days
 */
async function processInactiveActiveUsers(
  config: InactivityJobConfig,
  enableLogging: boolean
): Promise<{ deactivatedCount: number; errorCount: number; errorDetails: string[] }> {
  let deactivatedCount = 0;
  let errorCount = 0;
  const errorDetails: string[] = [];

  const inactiveDaysThreshold = config.inactiveDaysForDeactivation;
  const now = new Date();

  let skip = 0;
  let hasMore = true;

  while (hasMore) {
    try {
      const activeUsers = await prisma.user.findMany({
        where: {
          status: 'active',
        },
        select: {
          id: true,
          username: true,
          lastActivityAt: true,
          createdAt: true,
          status: true,
        },
        take: config.batchSize,
        skip,
      });

      if (activeUsers.length === 0) {
        hasMore = false;
        break;
      }

      // Identify users to deactivate
      const usersToDeactivate = activeUsers.filter((user) => {
        const referenceDate = getReferenceActivityDate(user as PrismaUser);
        const daysSinceActivity = calculateDaysDifference(referenceDate, now);
        return daysSinceActivity >= inactiveDaysThreshold;
      });

      if (usersToDeactivate.length > 0) {
        // Process in a transaction
        await prisma.$transaction(async (tx) => {
          for (const user of usersToDeactivate) {
            try {
              const referenceDate = getReferenceActivityDate(user as PrismaUser);
              const daysSinceActivity = calculateDaysDifference(referenceDate, now);

              if (enableLogging) {
                console.log(
                  `[InactivityJob] Deactivating user ${user.username} (id: ${user.id}) ` +
                    `- inactive for ${daysSinceActivity} days`
                );
              }

              // Update user status
              await tx.user.update({
                where: { id: user.id },
                data: {
                  status: 'deactivated' as Status,
                  deactivatedAt: now,
                },
              });

              // Log the change
              await logStatusChange(
                tx,
                user.id,
                'auto_deactivate_inactive',
                user.status,
                'deactivated'
              );

              deactivatedCount++;
            } catch (err) {
              errorCount++;
              const errorMsg = `Failed to deactivate user ${user.id}: ${err instanceof Error ? err.message : 'Unknown error'}`;
              errorDetails.push(errorMsg);
              console.error(`[InactivityJob] ${errorMsg}`);
            }
          }
        });
      }

      skip += config.batchSize;
    } catch (err) {
      errorCount++;
      const errorMsg = `Error processing batch at skip=${skip}: ${err instanceof Error ? err.message : 'Unknown error'}`;
      errorDetails.push(errorMsg);
      console.error(`[InactivityJob] ${errorMsg}`);
      skip += config.batchSize; // Continue to next batch
    }
  }

  return { deactivatedCount, errorCount, errorDetails };
}

/**
 * Process deactivated users and mark as pending_deletion if deactivated for 180+ days
 */
async function processLongDeactivatedUsers(
  config: InactivityJobConfig,
  enableLogging: boolean
): Promise<{ pendingDeletionCount: number; errorCount: number; errorDetails: string[] }> {
  let pendingDeletionCount = 0;
  let errorCount = 0;
  const errorDetails: string[] = [];

  const pendingDeletionDaysThreshold = config.inactiveDaysForPendingDeletion;
  const now = new Date();

  let skip = 0;
  let hasMore = true;

  while (hasMore) {
    try {
      const deactivatedUsers = await prisma.user.findMany({
        where: {
          status: 'deactivated',
          deactivatedAt: {
            not: null,
          },
        },
        select: {
          id: true,
          username: true,
          deactivatedAt: true,
          lastActivityAt: true,
          createdAt: true,
          status: true,
        },
        take: config.batchSize,
        skip,
      });

      if (deactivatedUsers.length === 0) {
        hasMore = false;
        break;
      }

      // Identify users to mark as pending_deletion
      const usersForPendingDeletion = deactivatedUsers.filter((user) => {
        const deactivatedDate = user.deactivatedAt || user.lastActivityAt || user.createdAt;
        const daysSinceDeactivation = calculateDaysDifference(deactivatedDate, now);
        return daysSinceDeactivation >= pendingDeletionDaysThreshold;
      });

      if (usersForPendingDeletion.length > 0) {
        // Process in a transaction
        await prisma.$transaction(async (tx) => {
          for (const user of usersForPendingDeletion) {
            try {
              const deactivatedDate = user.deactivatedAt || user.lastActivityAt || user.createdAt;
              const daysSinceDeactivation = calculateDaysDifference(deactivatedDate, now);

              if (enableLogging) {
                console.log(
                  `[InactivityJob] Marking user ${user.username} (id: ${user.id}) as pending_deletion ` +
                    `- deactivated for ${daysSinceDeactivation} days`
                );
              }

              // Update user status
              await tx.user.update({
                where: { id: user.id },
                data: {
                  status: 'pending_deletion' as Status,
                },
              });

              // Log the change
              await logStatusChange(
                tx,
                user.id,
                'auto_pending_deletion_inactive',
                user.status,
                'pending_deletion'
              );

              pendingDeletionCount++;
            } catch (err) {
              errorCount++;
              const errorMsg = `Failed to mark user ${user.id} for pending_deletion: ${err instanceof Error ? err.message : 'Unknown error'}`;
              errorDetails.push(errorMsg);
              console.error(`[InactivityJob] ${errorMsg}`);
            }
          }
        });
      }

      skip += config.batchSize;
    } catch (err) {
      errorCount++;
      const errorMsg = `Error processing deactivated batch at skip=${skip}: ${err instanceof Error ? err.message : 'Unknown error'}`;
      errorDetails.push(errorMsg);
      console.error(`[InactivityJob] ${errorMsg}`);
      skip += config.batchSize; // Continue to next batch
    }
  }

  return { pendingDeletionCount, errorCount, errorDetails };
}

/**
 * Main inactivity job function
 * Evaluates and updates user status based on inactivity
 *
 * @param config Configuration for the inactivity job
 * @returns Result containing counts of affected users and errors
 */
export async function runInactivityJob(
  config: Partial<InactivityJobConfig> = {}
): Promise<InactivityJobResult> {
  const startTime = Date.now();
  const enableLogging = config.enableLogging !== false;

  // Merge config with defaults
  const finalConfig: InactivityJobConfig = {
    inactiveDaysForDeactivation: config.inactiveDaysForDeactivation || 90,
    inactiveDaysForPendingDeletion: config.inactiveDaysForPendingDeletion || 180,
    batchSize: config.batchSize || 1000,
    systemUserId: config.systemUserId,
    enableLogging,
  };

  try {
    if (enableLogging) {
      console.log('[InactivityJob] Starting inactivity evaluation job');
      console.log(`[InactivityJob] Config: ${JSON.stringify(finalConfig)}`);
      console.log(`[InactivityJob] Current time: ${toLocal(new Date())}`);
    }

    // Process active users for deactivation
    const activeUserResult = await processInactiveActiveUsers(finalConfig, enableLogging);

    // Process deactivated users for pending deletion
    const deactivatedUserResult = await processLongDeactivatedUsers(finalConfig, enableLogging);

    const durationMs = Date.now() - startTime;
    const totalErrors = activeUserResult.errorCount + deactivatedUserResult.errorCount;
    const allErrorDetails = [
      ...activeUserResult.errorDetails,
      ...deactivatedUserResult.errorDetails,
    ];

    const result: InactivityJobResult = {
      deactivated: activeUserResult.deactivatedCount,
      pendingDeletion: deactivatedUserResult.pendingDeletionCount,
      errors: totalErrors,
      durationMs,
      errorDetails: allErrorDetails,
      success: totalErrors === 0,
    };

    if (enableLogging) {
      console.log('[InactivityJob] Job completed successfully');
      console.log(`[InactivityJob] Summary: ${JSON.stringify(result)}`);
    }

    return result;
  } catch (err) {
    const durationMs = Date.now() - startTime;
    const errorMsg = err instanceof Error ? err.message : 'Unknown error';

    console.error(`[InactivityJob] Critical error: ${errorMsg}`);

    return {
      deactivated: 0,
      pendingDeletion: 0,
      errors: 1,
      durationMs,
      errorDetails: [errorMsg],
      success: false,
    };
  }
}

/**
 * Manual execution support for CLI
 * Usage: node ./dist/jobs/inactivity.job.js --run-once
 */
if (require.main === module) {
  const args = process.argv.slice(2);
  const runOnce = args.includes('--run-once');

  if (runOnce) {
    console.log('[InactivityJob] Running in manual mode (--run-once)');

    runInactivityJob({
      enableLogging: true,
    })
      .then((result) => {
        console.log('[InactivityJob] Job execution completed');
        console.log(JSON.stringify(result, null, 2));
        process.exit(result.success ? 0 : 1);
      })
      .catch((err) => {
        console.error('[InactivityJob] Fatal error:', err);
        process.exit(1);
      });
  } else {
    console.log('Usage: node ./dist/jobs/inactivity.job.js --run-once');
    process.exit(0);
  }
}

export default runInactivityJob;
