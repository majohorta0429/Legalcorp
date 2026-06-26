export interface Proceso {
  idProceso: number;
  idConexion: number;
  llaveProceso: string;
  fechaProceso: string;
  fechaUltimaActuacion: string;
  despacho: string;
  departamento: string;
  sujetosProcesales: string;
  claseProceso: string;
  tipoProceso: string;
  detailInfo?: any;
}

export interface Actuacion {
  idRegActuacion: number;
  idProceso: number;
  actuacion: string;
  anotacion: string | null;
  fechaActuacion: string;
  fechaRegistro: string;
  fechaInicial: string | null;
  fechaFinal: string | null;
  consecutivo: number;
  codReglas: string;
}

export interface WatchlistItem {
  radicacion: string;
  idProceso: number | string;
  lastUpdate: string;
  addedAt: string;
  data: Proceso;
  hasNewActions?: boolean;
  firmId?: string;
  addedBy?: string;
  privateNote?: string;
  customSubtitle?: string;
  isVisibleToMembers?: boolean;
  allowedUsers?: string[];
  detailInfo?: any;
  categoria?: 'Civil' | 'Laboral' | 'Penal' | 'Administrativo' | 'Otro' | string;
  favorito?: boolean;
  lastReloadedDate?: string;
}

export type UserRole = 'DUENO' | 'DEPENDIENTE';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  type: 'judicial' | 'personal';
  description?: string;
  radicacion?: string;
  createdBy?: string;
  createdAt?: string;
}

export interface UserProfile {
  nombre: string;
  empresa: string;
  cargo: string;
  role: UserRole;
  firmId: string;
  email: string;
  theme?: 'light' | 'dark';
  autoUpdateHour?: number | string;
  needsOnboarding?: boolean;
  celular?: string;
  ciudad?: string;
  linkedin?: string;
  paginaWeb?: string;
  lastLogin?: string;
  loginHistory?: string[];
  membership?: 'free' | 'premium' | 'business' | 'total';
  manualReloadsResetDate?: string;
  manualReloadsToday?: number;
  permissions?: {
    canCreateManual: boolean;
    canDeleteProcesses: boolean;
    canEditNotes: boolean;
    canToggleVisibility?: boolean;
    canCreateTags?: boolean;
  };
}

export interface NotificationItem {
  id: string;
  message: string;
  type: 'collaborator_created' | 'collaborator_first_login' | 'note_added' | 'tag_updated' | 'court_act' | 'other';
  createdAt: any;
  readBy?: string[];
  refId?: string;
  radicacion?: string;
}

export interface ActivationCode {
  id?: string;
  code: string;
  plan: 'premium' | 'business' | 'total';
  used: boolean;
  usedBy?: string;
  usedByEmail?: string;
  createdAt: string;
  usedAt?: string;
}
