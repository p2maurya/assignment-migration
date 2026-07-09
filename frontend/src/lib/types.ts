// src/lib/types.ts
// Shared types mirroring the Hono backend's API responses.

export interface User {
	id: string;
	email: string;
	name: string;
}

export interface SMTPConfig {
	id: string;
	name: string;
	host: string;
	port: number;
	secure: boolean;
	user: string;
	fromEmail: string;
	fromName: string;
	isDefault: boolean;
	createdAt: string;
}

export interface EmailLog {
	id: string;
	email: string;
	status: 'Sent' | 'Failed' | 'Error';
	message?: string;
	timestamp: string;
	messageId?: string;
	firstName?: string;
	company?: string;
	subject?: string;
}

export interface LogStats {
	total: number;
	sent: number;
	failed: number;
	errors: number;
}

export interface BatchConfig {
	batchSize: number;
	emailDelay: number;
	batchDelay: number;
	enabled: boolean;
}

export interface BatchJob {
	id: string;
	totalContacts: number;
	currentBatch: number;
	totalBatches: number;
	emailsSent: number;
	emailsFailed: number;
	status: 'Running' | 'Paused' | 'Completed' | 'Failed';
	startTime: string;
	config: BatchConfig;
	nextBatchTime?: string;
}

export interface BatchStatus {
	isRunning: boolean;
	currentJob: BatchJob | null;
	totalJobs: number;
	completedJobs: number;
}

export interface ScheduledJob {
	id: string;
	userId: string;
	scheduledTime: string;
	notifyEmail?: string;
	notifyBrowser?: boolean;
	status: 'scheduled' | 'running' | 'completed' | 'failed' | 'cancelled';
	createdAt: string;
	startedAt?: string;
	completedAt?: string;
	contactCount: number;
	subject: string;
	useBatch: boolean;
	configName?: string;
}

export interface ContactPreview {
	Email: string;
	FirstName?: string;
	LastName?: string;
	Company?: string;
	[key: string]: unknown;
}

export interface PollStatus {
	pollNeeded: boolean;
	pollInterval: number;
	hasActiveBatch: boolean;
	hasScheduledJobs: boolean;
	hasRunningScheduledJobs: boolean;
	activeBatchCount: number;
	scheduledJobCount: number;
	lastUpdated: string;
}

export interface ApiResponse<T = unknown> {
	success: boolean;
	message?: string;
	data?: T;
	[key: string]: unknown;
}

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
	id: number;
	kind: ToastKind;
	message: string;
}
