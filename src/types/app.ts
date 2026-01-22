// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export interface FilamentInventar {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    farbe?: string;
    anzahl_spulen?: number;
    notizen?: string;
    hersteller?: string;
    material?: string;
  };
}

export interface FilamentVerwendung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    filament_referenz?: string; // applookup -> URL zu 'FilamentInventar' Record
    ausleihende_person?: string;
    ausleihdatum?: string; // Format: YYYY-MM-DD oder ISO String
    rueckgabedatum?: string; // Format: YYYY-MM-DD oder ISO String
    status?: 'ausgeliehen' | 'zurueckgegeben' | 'leer';
    bemerkungen?: string;
  };
}

export interface SpuleAuschecken {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    filament_auswahl?: string; // applookup -> URL zu 'FilamentInventar' Record
    name_ausleiher?: string;
  };
}

export const APP_IDS = {
  FILAMENT_INVENTAR: '6971f1524da9758b2e862833',
  FILAMENT_VERWENDUNG: '6971f1586da1ff1ab7ed193b',
  SPULE_AUSCHECKEN: '6971f159752c42450f36e8c5',
} as const;

// Helper Types for creating new records
export type CreateFilamentInventar = FilamentInventar['fields'];
export type CreateFilamentVerwendung = FilamentVerwendung['fields'];
export type CreateSpuleAuschecken = SpuleAuschecken['fields'];