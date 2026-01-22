// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS } from '@/types/app';
import type { FilamentInventar, FilamentVerwendung, SpuleAuschecken } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://my.living-apps.de/rest';

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: string | null | undefined): string | null {
  if (!url) return null;
  // Extrahiere die letzten 24 Hex-Zeichen mit Regex
  const match = url.match(/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // Nutze Session Cookies für Auth
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) throw new Error(await response.text());
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

export class LivingAppsService {
  // --- FILAMENT_INVENTAR ---
  static async getFilamentInventar(): Promise<FilamentInventar[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.FILAMENT_INVENTAR}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getFilamentInventarEntry(id: string): Promise<FilamentInventar | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.FILAMENT_INVENTAR}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createFilamentInventarEntry(fields: FilamentInventar['fields']) {
    return callApi('POST', `/apps/${APP_IDS.FILAMENT_INVENTAR}/records`, { fields });
  }
  static async updateFilamentInventarEntry(id: string, fields: Partial<FilamentInventar['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.FILAMENT_INVENTAR}/records/${id}`, { fields });
  }
  static async deleteFilamentInventarEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.FILAMENT_INVENTAR}/records/${id}`);
  }

  // --- FILAMENT_VERWENDUNG ---
  static async getFilamentVerwendung(): Promise<FilamentVerwendung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.FILAMENT_VERWENDUNG}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getFilamentVerwendungEntry(id: string): Promise<FilamentVerwendung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.FILAMENT_VERWENDUNG}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createFilamentVerwendungEntry(fields: FilamentVerwendung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.FILAMENT_VERWENDUNG}/records`, { fields });
  }
  static async updateFilamentVerwendungEntry(id: string, fields: Partial<FilamentVerwendung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.FILAMENT_VERWENDUNG}/records/${id}`, { fields });
  }
  static async deleteFilamentVerwendungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.FILAMENT_VERWENDUNG}/records/${id}`);
  }

  // --- SPULE_AUSCHECKEN ---
  static async getSpuleAuschecken(): Promise<SpuleAuschecken[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.SPULE_AUSCHECKEN}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getSpuleAuscheckenEntry(id: string): Promise<SpuleAuschecken | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.SPULE_AUSCHECKEN}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createSpuleAuscheckenEntry(fields: SpuleAuschecken['fields']) {
    return callApi('POST', `/apps/${APP_IDS.SPULE_AUSCHECKEN}/records`, { fields });
  }
  static async updateSpuleAuscheckenEntry(id: string, fields: Partial<SpuleAuschecken['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.SPULE_AUSCHECKEN}/records/${id}`, { fields });
  }
  static async deleteSpuleAuscheckenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.SPULE_AUSCHECKEN}/records/${id}`);
  }

}