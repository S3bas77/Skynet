import prisma from '../config/database';
import { collectMetrics } from './metrics.service';
import type { ServerSnapshot } from '../types/entities';

export type DashboardData = ServerSnapshot & {
	total_users: number | null;
	active_users: number | null;
	total_groups: number | null;
};

const CACHE_TTL_MS = 30 * 1000;
let cachedServerSnapshot: ServerSnapshot | null = null;
let lastCacheTimestamp = 0;

const isCacheFresh = (): boolean => {
	return (
		cachedServerSnapshot !== null &&
		Date.now() - lastCacheTimestamp < CACHE_TTL_MS
	);
};

const updateCache = (snapshot: ServerSnapshot): void => {
	cachedServerSnapshot = snapshot;
	lastCacheTimestamp = Date.now();
};

export const getDashboardData = async (): Promise<DashboardData> => {
	let snapshot: ServerSnapshot | null = null;

	if (isCacheFresh()) {
		snapshot = cachedServerSnapshot;
	} else {
		try {
			snapshot = collectMetrics();
			updateCache(snapshot);
		} catch (error) {
			console.error('Error collecting server metrics:', error);
			snapshot = cachedServerSnapshot;
		}
	}

	let total_users: number | null = null;
	let active_users: number | null = null;
	let total_groups: number | null = null;

	try {
		const [totalUsers, activeUsers, totalGroups] = await Promise.all([
			prisma.user.count(),
			prisma.user.count({ where: { status: 'active' } }),
			prisma.group.count(),
		]);

		total_users = totalUsers;
		active_users = activeUsers;
		total_groups = totalGroups;
	} catch (error) {
		console.error('Error fetching dashboard counts from Prisma:', error);
	}

	const fallbackTime = new Date().toISOString();

	return {
		server_status: snapshot?.server_status ?? 'offline',
		ram_used_percent: snapshot?.ram_used_percent ?? null,
		swap_used_percent: snapshot?.swap_used_percent ?? null,
		disk_used_percent: snapshot?.disk_used_percent ?? null,
		process_count: snapshot?.process_count ?? null,
		mounted_filesystems_count: snapshot?.mounted_filesystems_count ?? null,
		total_users,
		active_users,
		total_groups,
		server_time: snapshot?.server_time ?? fallbackTime,
		captured_at: snapshot?.captured_at ?? fallbackTime,
	};
};
