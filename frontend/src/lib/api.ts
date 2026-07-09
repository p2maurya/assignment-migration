// src/lib/api.ts
// Thin, centralized wrapper around fetch() for every backend endpoint.
// All requests go through the Vite dev proxy (see vite.config.ts) in
// development, and should be reverse-proxied to the same origin in
// production, so relative paths + `credentials: 'include'` work everywhere.

const API_BASE =
	import.meta.env.VITE_API_URL || 'http://localhost:3000';
import type {
	ApiResponse,
	BatchStatus,
	ContactPreview,
	EmailLog,
	LogStats,
	PollStatus,
	ScheduledJob,
	SMTPConfig,
	User
} from './types';

class ApiError extends Error {
	status: number;
	constructor(message: string, status: number) {
		super(message);
		this.status = status;
	}
}

async function request<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
	const res = await fetch(`${API_BASE}${path}`, {
		credentials: 'include',
		...options,
		headers:
			options.body instanceof FormData
				? options.headers
				: { 'Content-Type': 'application/json', ...options.headers }
	});

	// Some endpoints (CSV/JSON export) return raw text, not JSON.
	const contentType = res.headers.get('content-type') || '';
	const isJson = contentType.includes('application/json');
	const payload = isJson ? await res.json() : await res.text();

	if (!res.ok) {
		const message =
			isJson && payload && typeof payload === 'object' && 'message' in payload
				? String((payload as ApiResponse).message)
				: `Request failed (${res.status})`;
		throw new ApiError(message, res.status);
	}

	return payload as T;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const authApi = {
	register(name: string, email: string, password: string) {
		return request<ApiResponse<never> & { user?: User }>('/auth/register', {
			method: 'POST',
			body: JSON.stringify({ name, email, password })
		});
	},
	login(email: string, password: string) {
		return request<ApiResponse<never> & { user?: User }>('/auth/login', {
			method: 'POST',
			body: JSON.stringify({ email, password })
		});
	},
	logout() {
		return request<ApiResponse>('/auth/logout', { method: 'POST' });
	},
	me() {
		return request<ApiResponse<never> & { user?: User }>('/auth/me');
	}
};

// ---------------------------------------------------------------------------
// SMTP Configurations
// ---------------------------------------------------------------------------

export interface SMTPConfigInput {
	name: string;
	host: string;
	port: number;
	secure: boolean;
	user: string;
	pass: string;
	fromEmail: string;
	fromName: string;
	isDefault?: boolean;
}

export const configApi = {
	list() {
		return request<ApiResponse & { userConfigs: SMTPConfig[] }>('/config/smtp');
	},
	create(data: SMTPConfigInput) {
		return request<ApiResponse & { configId: string }>('/config/smtp', {
			method: 'POST',
			body: JSON.stringify(data)
		});
	},
	update(id: string, data: Partial<SMTPConfigInput>) {
		return request<ApiResponse>(`/config/smtp/${id}`, {
			method: 'PUT',
			body: JSON.stringify(data)
		});
	},
	remove(id: string) {
		return request<ApiResponse>(`/config/smtp/${id}`, { method: 'DELETE' });
	},
	setDefault(id: string) {
		return request<ApiResponse>(`/config/smtp/${id}/default`, { method: 'POST' });
	},
	test(data: Pick<SMTPConfigInput, 'host' | 'port' | 'secure' | 'user' | 'pass'>) {
		return request<ApiResponse>('/config/smtp/test', {
			method: 'POST',
			body: JSON.stringify(data)
		});
	}
};

// ---------------------------------------------------------------------------
// Sending / Batches / Scheduling
// ---------------------------------------------------------------------------

export const sendApi = {
	send(formData: FormData) {
		return request<
			ApiResponse & {
				jobId?: string;
				contactCount?: number;
				batchMode?: boolean;
				scheduledMode?: boolean;
				configUsed?: string;
			}
		>('/send', { method: 'POST', body: formData });
	},
	parseExcel(file: File) {
		const fd = new FormData();
		fd.append('excelFile', file);
		return request<ApiResponse & { contacts: ContactPreview[]; totalCount: number }>(
			'/parse-excel',
			{ method: 'POST', body: fd }
		);
	},
	providerInfo(smtpHost: string, hasNotification: boolean) {
		const fd = new FormData();
		fd.append('smtpHost', smtpHost);
		fd.append('hasNotification', String(hasNotification));
		return request<
			ApiResponse & {
				data: {
					provider: string;
					dailyLimit: number;
					maxContacts: number;
					recommendedBatchSize: number;
					recommendedDelay: number;
				};
			}
		>('/provider-info', { method: 'POST', body: fd });
	},
	batchStatus() {
		return request<ApiResponse & { data: BatchStatus }>('/batch-status');
	},
	pauseBatch() {
		return request<ApiResponse>('/batch-pause', { method: 'POST' });
	},
	resumeBatch() {
		return request<ApiResponse>('/batch-resume', { method: 'POST' });
	},
	cancelBatch() {
		return request<ApiResponse>('/batch-cancel', { method: 'DELETE' });
	},
	scheduledJobs() {
		return request<ApiResponse & { data: ScheduledJob[] }>('/scheduled-jobs');
	},
	cancelScheduledJob(id: string) {
		return request<ApiResponse>(`/scheduled-jobs/${id}`, { method: 'DELETE' });
	}
};

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export const dashboardApi = {
	pollStatus() {
		return request<ApiResponse & { data: PollStatus }>('/dashboard/poll-status');
	},
	data() {
		return request<
			ApiResponse & { data: { batch: BatchStatus | null; scheduledJobs: ScheduledJob[] } }
		>('/dashboard/data');
	}
};

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

export const reportApi = {
	get() {
		return request<ApiResponse & { data: { logs: EmailLog[]; stats: LogStats } }>('/report');
	},
	exportUrl(format: 'csv' | 'json') {
		return `/report/export/${format}`;
	},
	clear() {
		return request<ApiResponse>('/report/clear', { method: 'DELETE' });
	}
};

export { ApiError };
