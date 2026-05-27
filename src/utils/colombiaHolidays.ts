import { format } from 'date-fns';

/**
 * Calculates Easter Sunday for a given year using Meeus/Jones/Butcher algorithm.
 */
export function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const L = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * L) / 451);
  const month = Math.floor((h + L - 7 * m + 114) / 31);
  const day = ((h + L - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * Moves a date to the following Monday if it does not fall on a Monday under "Ley Emiliani" (Ley 51 de 1983).
 */
export function moveToNextMonday(date: Date): Date {
  const day = date.getDay(); // 0 = Sunday, 1 = Monday, 2 = Tuesday...
  if (day === 1) return date;
  const diff = (8 - day) % 7;
  const result = new Date(date);
  result.setDate(date.getDate() + (diff === 0 ? 7 : diff));
  return result;
}

/**
 * Generates all Colombian national holidays for a given year.
 * Returns a dictionary with key "yyyy-MM-dd" and value as holiday name.
 */
export function getColombiaHolidays(year: number): Record<string, string> {
  const holidays: Record<string, string> = {};

  const addHoliday = (date: Date, name: string) => {
    const key = format(date, 'yyyy-MM-dd');
    holidays[key] = name;
  };

  // 1. Fixed Holidays (No "Ley Emiliani")
  addHoliday(new Date(year, 0, 1), 'Año Nuevo');
  addHoliday(new Date(year, 4, 1), 'Día del Trabajo');
  addHoliday(new Date(year, 6, 20), 'Grito de Independencia');
  addHoliday(new Date(year, 7, 7), 'Batalla de Boyacá');
  addHoliday(new Date(year, 11, 8), 'Inmaculada Concepción');
  addHoliday(new Date(year, 11, 25), 'Navidad');

  // 2. Moveable Holidays under Ley Emiliani (Moved to next Monday)
  addHoliday(moveToNextMonday(new Date(year, 0, 6)), 'Reyes Magos');
  addHoliday(moveToNextMonday(new Date(year, 2, 19)), 'Día de San José');
  addHoliday(moveToNextMonday(new Date(year, 5, 29)), 'San Pedro y San Pablo');
  addHoliday(moveToNextMonday(new Date(year, 7, 15)), 'Asunción de la Virgen');
  addHoliday(moveToNextMonday(new Date(year, 9, 12)), 'Día de la Raza');
  addHoliday(moveToNextMonday(new Date(year, 10, 1)), 'Todos los Santos');
  addHoliday(moveToNextMonday(new Date(year, 10, 11)), 'Independencia de Cartagena');

  // 3. Easter-dependent (Holy Week - Fixed)
  const easter = getEasterSunday(year);

  // Holy Thursday (Jueves Santo) -> 3 days before Easter
  const holyThursday = new Date(easter);
  holyThursday.setDate(easter.getDate() - 3);
  addHoliday(holyThursday, 'Jueves Santo');

  // Holy Friday (Viernes Santo) -> 2 days before Easter
  const holyFriday = new Date(easter);
  holyFriday.setDate(easter.getDate() - 2);
  addHoliday(holyFriday, 'Viernes Santo');

  // Movable Easter-dependent holidays
  // Ascensión del Señor -> Easter + 43 days
  const ascension = new Date(easter);
  ascension.setDate(easter.getDate() + 43);
  addHoliday(ascension, 'Día de la Ascensión');

  // Corpus Christi -> Easter + 64 days
  const corpusChristi = new Date(easter);
  corpusChristi.setDate(easter.getDate() + 64);
  addHoliday(corpusChristi, 'Corpus Christi');

  // Sagrado Corazón de Jesús -> Easter + 71 days
  const sagradoCorazon = new Date(easter);
  sagradoCorazon.setDate(easter.getDate() + 71);
  addHoliday(sagradoCorazon, 'Sagrado Corazón de Jesús');

  return holidays;
}

/**
 * Checks if a given date is a holiday or a weekend.
 */
export function getDayStatus(date: Date): {
  isHoliday: boolean;
  holidayName?: string;
  isWeekend: boolean;
  isWorkingDay: boolean;
} {
  const dayOfWeek = date.getDay(); // 0 is Sunday, 6 is Saturday
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  
  const holidays = getColombiaHolidays(date.getFullYear());
  const key = format(date, 'yyyy-MM-dd');
  const holidayName = holidays[key];
  const isHoliday = !!holidayName;
  const isWorkingDay = !isWeekend && !isHoliday;

  return {
    isHoliday,
    holidayName,
    isWeekend,
    isWorkingDay,
  };
}
