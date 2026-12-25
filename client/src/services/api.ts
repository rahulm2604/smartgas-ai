import { SensorReading, AlertItem, SystemSettings, User } from '../types';

const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const BASE_URL = rawApiBase
  ? (rawApiBase.endsWith('/api') ? rawApiBase : `${rawApiBase}/api`)
  : '/api';

/**
 * Safely parse response body as JSON without throwing unhandled syntax errors.
 * Handles empty body, HTML errors, 500/502/504 Vite proxy errors, and network issues.
 */
async function parseResponseBody<T = any>(res: Response, fallbackError = 'Request failed'): Promise<T> {
  const text = await res.text();
  let data: any = null;

  if (text && text.trim().length > 0) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    // 1. If backend returned explicit JSON error message
    if (data && typeof data === 'object') {
      if (typeof data.error === 'string' && data.error.trim()) {
        throw new Error(data.error);
      }
      if (typeof data.message === 'string' && data.message.trim()) {
        throw new Error(data.message);
      }
    }

    // 2. If proxy error or gateway timeout / connection refused (e.g. status 500, 502, 503, 504)
    if (res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504) {
      throw new Error(
        'SmartGas backend server is not responding. Please ensure the backend service is online.'
      );
    }

    // 3. Unauthorized
    if (res.status === 401) {
      throw new Error('Invalid email or password');
    }

    // 4. Bad request
    if (res.status === 400) {
      throw new Error('Invalid request parameters');
    }

    throw new Error(res.statusText || fallbackError);
  }

  // If response is OK but body was empty
  if (data === null) {
    return {} as T;
  }

  return data as T;
}

/**
 * Robust fetch wrapper that catches network drops and safely parses responses
 */
async function safeFetch<T = any>(
  input: RequestInfo | URL,
  init?: RequestInit,
  fallbackError = 'Request failed'
): Promise<T> {
  try {
    const res = await fetch(input, init);
    return await parseResponseBody<T>(res, fallbackError);
  } catch (err: any) {
    // If it's already a descriptive Error from parseResponseBody, rethrow it
    if (err instanceof Error && !err.message.includes('fetch')) {
      throw err;
    }
    // Network / connection drop error
    throw new Error(
      'Unable to connect to SmartGas server. Please check your network or backend service configuration.'
    );
  }
}

export const api = {
  async checkHealth(): Promise<{ online: boolean; message?: string }> {
    try {
      const res = await fetch(`${BASE_URL}/status`, { method: 'GET', signal: AbortSignal.timeout(8000) });
      if (res.ok) {
        return { online: true };
      }
      return { online: false, message: 'Server status check returned non-200' };
    } catch {
      return { online: false, message: 'Server offline' };
    }
  },

  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    return safeFetch<{ token: string; user: User }>(
      `${BASE_URL}/auth/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      },
      'Failed to login'
    );
  },

  async getStatus(): Promise<any> {
    return safeFetch<any>(`${BASE_URL}/status`, undefined, 'Failed to fetch status');
  },

  async getReadings(range = '15m', limit = 100): Promise<SensorReading[]> {
    const res = await safeFetch<SensorReading[]>(
      `${BASE_URL}/sensor-readings?range=${range}&limit=${limit}`,
      undefined,
      'Failed to fetch sensor readings'
    );
    return Array.isArray(res) ? res : [];
  },

  async getAlerts(filter?: { status?: string; risk?: string; search?: string }): Promise<AlertItem[]> {
    const params = new URLSearchParams();
    if (filter?.status) params.append('status', filter.status);
    if (filter?.risk) params.append('risk', filter.risk);
    if (filter?.search) params.append('search', filter.search);

    const res = await safeFetch<AlertItem[]>(
      `${BASE_URL}/alerts?${params.toString()}`,
      undefined,
      'Failed to fetch alerts'
    );
    return Array.isArray(res) ? res : [];
  },

  async acknowledgeAlert(id: number): Promise<void> {
    await safeFetch(`${BASE_URL}/alerts/${id}/ack`, { method: 'POST' }, 'Failed to acknowledge alert');
  },

  async deleteAlert(id: number): Promise<void> {
    await safeFetch(`${BASE_URL}/alerts/${id}`, { method: 'DELETE' }, 'Failed to delete alert');
  },

  async getAnalytics(): Promise<any> {
    return safeFetch<any>(`${BASE_URL}/analytics`, undefined, 'Failed to fetch analytics');
  },

  async getSettings(): Promise<SystemSettings> {
    return safeFetch<SystemSettings>(`${BASE_URL}/settings`, undefined, 'Failed to fetch settings');
  },

  async updateSettings(settings: Partial<SystemSettings>): Promise<void> {
    await safeFetch(
      `${BASE_URL}/settings`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      },
      'Failed to update settings'
    );
  },

  async triggerSimulation(action: 'start' | 'stop' | 'leak' | 'spike' | 'safe' | 'reset' | 'acknowledge'): Promise<void> {
    await safeFetch(`${BASE_URL}/simulation/${action}`, { method: 'POST' }, 'Failed to trigger simulation');
  },

  async setSpeed(speed: 'slow' | 'normal' | 'fast'): Promise<void> {
    await safeFetch(
      `${BASE_URL}/simulation/speed`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ speed })
      },
      'Failed to set simulation speed'
    );
  },

  // ----------------------------------------------------
  // ELECTRICAL SAFETY (MODULE 1)
  // ----------------------------------------------------
  async getMainPower(): Promise<{ status: 'ON' | 'OFF'; safetyMode: string; lastEvent: any }> {
    return safeFetch(`${BASE_URL}/power`, undefined, 'Failed to fetch main power status');
  },

  async setMainPower(status: 'ON' | 'OFF', reason?: string, room?: string): Promise<void> {
    await safeFetch(
      `${BASE_URL}/power/set`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reason, room })
      },
      'Failed to set main power'
    );
  },

  async getElectricalSafetyEvents(): Promise<any[]> {
    const res = await safeFetch<any[]>(`${BASE_URL}/electrical-safety-events`, undefined, 'Failed to fetch electrical events');
    return Array.isArray(res) ? res : [];
  },

  // ----------------------------------------------------
  // ROOM-WISE FIRE SAFETY (MODULE 2)
  // ----------------------------------------------------
  async getRooms(): Promise<{ rooms: any[]; fireEmergency: any }> {
    return safeFetch(`${BASE_URL}/rooms`, undefined, 'Failed to fetch rooms');
  },

  async addRoom(name: string): Promise<any> {
    return safeFetch(
      `${BASE_URL}/rooms`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      },
      'Failed to add room'
    );
  },

  async updateRoomName(id: number, name: string): Promise<any> {
    return safeFetch(
      `${BASE_URL}/rooms/${id}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      },
      'Failed to update room'
    );
  },

  async deleteRoom(id: number): Promise<void> {
    await safeFetch(`${BASE_URL}/rooms/${id}`, { method: 'DELETE' }, 'Failed to delete room');
  },

  async triggerRoomFire(id: number): Promise<void> {
    await safeFetch(`${BASE_URL}/rooms/${id}/trigger-fire`, { method: 'POST' }, 'Failed to trigger room fire');
  },

  async setRoomTemp(id: number, temperature: number): Promise<void> {
    await safeFetch(
      `${BASE_URL}/rooms/${id}/set-temp`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ temperature })
      },
      'Failed to set room temperature'
    );
  },

  async setRoomFlame(id: number, flameStatus: 'DETECTED' | 'NOT DETECTED'): Promise<void> {
    await safeFetch(
      `${BASE_URL}/rooms/${id}/set-flame`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flameStatus })
      },
      'Failed to set room flame status'
    );
  },

  async resetRoom(id: number): Promise<void> {
    await safeFetch(`${BASE_URL}/rooms/${id}/reset`, { method: 'POST' }, 'Failed to reset room');
  },

  async resetAllRooms(): Promise<void> {
    await safeFetch(`${BASE_URL}/rooms/reset-all`, { method: 'POST' }, 'Failed to reset all rooms');
  },

  async getRoomFireEvents(): Promise<any[]> {
    const res = await safeFetch<any[]>(`${BASE_URL}/room-fire-events`, undefined, 'Failed to fetch room fire events');
    return Array.isArray(res) ? res : [];
  },

  // ----------------------------------------------------
  // LPG FUEL & PREDICTION (MODULE 3, 4, 6)
  // ----------------------------------------------------
  async getLpgStatus(): Promise<any> {
    return safeFetch(`${BASE_URL}/lpg/status`, undefined, 'Failed to fetch LPG status');
  },

  async setLpgLevel(percentage: number): Promise<any> {
    return safeFetch(
      `${BASE_URL}/lpg/set-level`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ percentage })
      },
      'Failed to set LPG level'
    );
  },

  async startLpgSim(): Promise<void> {
    await safeFetch(`${BASE_URL}/lpg/start`, { method: 'POST' }, 'Failed to start LPG simulation');
  },

  async pauseLpgSim(): Promise<void> {
    await safeFetch(`${BASE_URL}/lpg/pause`, { method: 'POST' }, 'Failed to pause LPG simulation');
  },

  async resetLpg(): Promise<void> {
    await safeFetch(`${BASE_URL}/lpg/reset`, { method: 'POST' }, 'Failed to reset LPG level');
  },

  async getFuelConsumptionHistory(): Promise<any[]> {
    const res = await safeFetch<any[]>(`${BASE_URL}/lpg/consumption-history`, undefined, 'Failed to fetch fuel history');
    return Array.isArray(res) ? res : [];
  },

  async getRefillNotifications(): Promise<any[]> {
    const res = await safeFetch<any[]>(`${BASE_URL}/lpg/refill-notifications`, undefined, 'Failed to fetch refill notifications');
    return Array.isArray(res) ? res : [];
  },

  async ackRefillNotification(id: number): Promise<void> {
    await safeFetch(`${BASE_URL}/lpg/refill-notifications/${id}/ack`, { method: 'POST' }, 'Failed to ack notification');
  },

  // ----------------------------------------------------
  // SMART LPG BOOKINGS (MODULE 5)
  // ----------------------------------------------------
  async getBookings(): Promise<any[]> {
    const res = await safeFetch<any[]>(`${BASE_URL}/bookings`, undefined, 'Failed to fetch bookings');
    return Array.isArray(res) ? res : [];
  },

  async createBooking(booking: any): Promise<any> {
    return safeFetch(
      `${BASE_URL}/bookings`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking)
      },
      'Failed to submit LPG booking'
    );
  },

  async updateBookingStatus(id: string, statusUpdates: any): Promise<void> {
    await safeFetch(
      `${BASE_URL}/bookings/${id}/status`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(statusUpdates)
      },
      'Failed to update booking status'
    );
  },

  // ----------------------------------------------------
  // EMERGENCY AUDIT TRAIL
  // ----------------------------------------------------
  async getEmergencyHistory(): Promise<any[]> {
    const res = await safeFetch<any[]>(`${BASE_URL}/emergency-history`, undefined, 'Failed to fetch emergency history');
    return Array.isArray(res) ? res : [];
  },

  getExportUrl(type: 'readings' | 'alerts' | 'analytics'): string {
    return `${BASE_URL}/export/csv/${type}`;
  }
};

