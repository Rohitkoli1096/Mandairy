const API_BASE = '/api';

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export class ApiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = inMemoryAuthToken;
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  const rawText = await response.text();
  let data: any = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = { success: false, message: response.ok ? 'Invalid server response format.' : `HTTP ${response.status}` };
    }
  }

  if (!response.ok || data.success === false) {
    throw new ApiError(data.message || `Request failed (${response.status})`, response.status);
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials: string | { identifier?: string; email?: string; password?: string }) => {
    const payload = typeof credentials === 'string' ? { identifier: credentials } : credentials;
    return request<any>('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
  },
  register: (payload: any) =>
    request<any>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request<any>('/auth/logout', { method: 'POST' }),
  getMe: () => request<any>('/auth/me'),
  updateProfile: (data: any) =>
    request<any>('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
  switchMandal: (mandalId: string) =>
    request<any>('/auth/switch-mandal', { method: 'POST', body: JSON.stringify({ mandalId }) }),
  forgotPassword: (identifier: string) =>
    request<any>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ identifier }) }),
  resetPassword: (payload: any) =>
    request<any>('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
  resetDemoData: () => request<any>('/admin/reset-demo', { method: 'POST' }),

  // Mandal
  getCurrentMandal: () => request<any>('/mandals/current'),
  getAllMandals: () => request<any>('/mandals'),
  updateMandal: (arg1: string | any, arg2?: any) => {
    if (typeof arg1 === 'string') {
      return request<any>(`/mandals/${arg1}`, { method: 'PUT', body: JSON.stringify(arg2 || {}) });
    }
    return request<any>('/mandals/current', { method: 'PUT', body: JSON.stringify(arg1 || {}) });
  },
  joinMandal: (code: string) =>
    request<any>('/mandals/join', { method: 'POST', body: JSON.stringify({ code }) }),

  // Utsavs
  getUtsavs: (mandalId?: string) =>
    request<any>(`/utsavs${mandalId ? `?mandalId=${mandalId}` : ''}`),
  getUtsavById: (id: string) => request<any>(`/utsavs/${id}`),
  createUtsav: (data: any) =>
    request<any>('/utsavs', { method: 'POST', body: JSON.stringify(data) }),
  updateUtsav: (id: string, data: any) =>
    request<any>(`/utsavs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUtsav: (id: string) => request<any>(`/utsavs/${id}`, { method: 'DELETE' }),

  // Income
  getIncome: (params?: Record<string, string>) => {
    const qs = new URLSearchParams(params || {}).toString();
    return request<any>(`/income${qs ? `?${qs}` : ''}`);
  },
  getIncomeById: (id: string) => request<any>(`/income/${id}`),
  createIncome: (data: any) =>
    request<any>('/income', { method: 'POST', body: JSON.stringify(data) }),
  voidIncome: (id: string, reason: string) =>
    request<any>(`/income/${id}/void`, { method: 'POST', body: JSON.stringify({ reason }) }),

  // Expenses
  getExpenses: (params?: Record<string, string>) => {
    const qs = new URLSearchParams(params || {}).toString();
    return request<any>(`/expenses${qs ? `?${qs}` : ''}`);
  },
  createExpense: (data: any) =>
    request<any>('/expenses', { method: 'POST', body: JSON.stringify(data) }),
  voidExpense: (id: string, reason: string) =>
    request<any>(`/expenses/${id}/void`, { method: 'POST', body: JSON.stringify({ reason }) }),

  // Pending Vargani
  getPendingVargani: (params?: Record<string, string>) => {
    const qs = new URLSearchParams(params || {}).toString();
    return request<any>(`/pending-vargani${qs ? `?${qs}` : ''}`);
  },
  createPendingVargani: (data: any) =>
    request<any>('/pending-vargani', { method: 'POST', body: JSON.stringify(data) }),
  updatePendingVargani: (id: string, data: any) =>
    request<any>(`/pending-vargani/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  convertPendingToIncome: (id: string, data: any) =>
    request<any>(`/pending-vargani/${id}/convert`, { method: 'POST', body: JSON.stringify(data) }),
  cancelPendingVargani: (id: string) =>
    request<any>(`/pending-vargani/${id}/cancel`, { method: 'POST' }),

  // Donors
  getDonors: (params?: Record<string, string>) => {
    const qs = new URLSearchParams(params || {}).toString();
    return request<any>(`/donors${qs ? `?${qs}` : ''}`);
  },
  getDonorById: (id: string) => request<any>(`/donors/${id}`),
  createDonor: (data: any) =>
    request<any>('/donors', { method: 'POST', body: JSON.stringify(data) }),

  // Receipts
  getReceipts: (params?: Record<string, string>) => {
    const qs = new URLSearchParams(params || {}).toString();
    return request<any>(`/receipts${qs ? `?${qs}` : ''}`);
  },
  getReceiptById: (id: string) => request<any>(`/receipts/${id}`),

  // Reports & Analytics
  getDashboardStats: (utsavId?: string) =>
    request<any>(`/reports/dashboard${utsavId ? `?utsavId=${utsavId}` : ''}`),
  getAnalytics: (params?: Record<string, string>) => {
    const qs = new URLSearchParams(params || {}).toString();
    return request<any>(`/reports/analytics${qs ? `?${qs}` : ''}`);
  },
  getFinancialReport: (utsavId?: string) =>
    request<any>(`/reports/analytics${utsavId ? `?utsavId=${utsavId}` : ''}`),
  exportAllMandalData: () => request<any>('/reports/export-all'),

  // Members
  getMembers: () => request<any>('/members'),
  createMember: (data: any) =>
    request<any>('/members', { method: 'POST', body: JSON.stringify(data) }),
  updateMember: (id: string, data: any) =>
    request<any>(`/members/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMember: (id: string) => request<any>(`/members/${id}`, { method: 'DELETE' }),

  // Documents
  getDocuments: (params?: string | { category?: string }) => {
    const category = typeof params === 'string' ? params : params?.category;
    return request<any>(`/documents${category ? `?category=${encodeURIComponent(category)}` : ''}`);
  },
  uploadDocument: (data: any) =>
    request<any>('/documents', { method: 'POST', body: JSON.stringify(data) }),
  deleteDocument: (id: string) => request<any>(`/documents/${id}`, { method: 'DELETE' }),

  // Audit Logs
  getAuditLogs: (params?: Record<string, string>) => {
    const qs = new URLSearchParams(params || {}).toString();
    return request<any>(`/audit-logs${qs ? `?${qs}` : ''}`);
  },

  // UPI QR
  getUpiQr: (params?: { amount?: number; note?: string }) => {
    const qs = new URLSearchParams(
      params
        ? {
            ...(params.amount ? { amount: String(params.amount) } : {}),
            ...(params.note ? { note: params.note } : {}),
          }
        : {}
    ).toString();
    return request<any>(`/upi/qr${qs ? `?${qs}` : ''}`);
  },

  // Alerts
  getAlerts: () => request<any>('/alerts'),

  // AI Assistant
  askAi: (arg: string | { question?: string; query?: string; utsavId?: string }) => {
    const question = typeof arg === 'string' ? arg : (arg.question || arg.query || '');
    return request<any>('/ai/ask', { method: 'POST', body: JSON.stringify({ question }) });
  },

  // Google OAuth via Firebase ID Token
  googleLogin: (payload: {
    idToken: string;
    mandalName?: string;
    mandalCode?: string;
    fullName?: string;
    mobile?: string;
  }) =>
    request<any>('/auth/google', { method: 'POST', body: JSON.stringify(payload) }),

  // Invites
  createInvite: (data: {
    role: string;
    designation?: string;
    email?: string;
    phone?: string;
    maxUses?: number;
    expiresInDays?: number;
  }) =>
    request<any>('/invites', { method: 'POST', body: JSON.stringify(data) }),
  getInvites: () => request<any>('/invites'),
  validateInvite: (code: string) => request<any>(`/invites/validate?code=${encodeURIComponent(code)}`),
  joinWithCode: (code: string) => request<any>('/invites/join', { method: 'POST', body: JSON.stringify({ code }) }),
  revokeInvite: (id: string) => request<any>(`/invites/${id}`, { method: 'DELETE' }),

  // Billing & Payments
  getBilling: () => request<any>('/billing'),
  createBillingOrder: (type: 'CREDIT_PACK' | 'TEMPLATE_UNLOCK', packageId: string) =>
    request<any>('/billing/orders', { method: 'POST', body: JSON.stringify({ type, packageId }) }),
  verifyPayment: (payload: { razorpayOrderId: string; razorpayPaymentId?: string; razorpaySignature?: string }) =>
    request<any>('/billing/verify', { method: 'POST', body: JSON.stringify(payload) }),
  switchReceiptTemplate: (templateId: string) =>
    request<any>('/billing/switch-template', { method: 'POST', body: JSON.stringify({ templateId }) }),

  // Automations
  getAutomations: () => request<any>('/automations'),
  updateAutomations: (payload: Record<string, any>) =>
    request<any>('/automations', { method: 'PUT', body: JSON.stringify(payload) }),
  runAutomationSweep: (action: 'PLEDGE_REMINDERS' | 'DAILY_DIGEST' | 'COLLECTOR_RECONCILIATION' | 'BUDGET_CHECK') =>
    request<any>('/automations/run', { method: 'POST', body: JSON.stringify({ action }) }),

  // Platform Admin
  getAdminStats: () => request<any>('/admin/stats'),
  adjustMandalBilling: (payload: {
    mandalId: string;
    creditsDelta?: number;
    reason?: string;
    addCredits?: number;
    note?: string;
    planTier?: string;
    unlockTemplate?: string;
  }) =>
    request<any>('/admin/adjust-billing', { method: 'POST', body: JSON.stringify(payload) }),
};
