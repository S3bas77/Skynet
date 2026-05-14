/**
 * Utilidad de normalización de zona horaria.
 *
 * Esta utilidad usa la zona IANA `America/La_Paz` por consistencia del negocio
 * y para evitar diferencias entre servidores, base de datos y logs.
 *
 * Está lista para integrarse en:
 * - backend/src/middleware/activity.middleware.ts
 * - creación de ServerSnapshot
 */
const TIME_ZONE = 'America/La_Paz';
const DEFAULT_LOCAL_FORMAT = 'yyyy-MM-dd HH:mm:ss';

const parseDateInput = (date: Date | string | number): Date => {
  if (date instanceof Date) {
    return date;
  }

  if (typeof date === 'number') {
    return new Date(date);
  }

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Fecha inválida: ${date}`);
  }

  return parsed;
};

const getTimeZoneParts = (date: Date, timeZone: string) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  return parts.reduce<Record<string, string>>((acc, part) => {
    if (part.type !== 'literal') {
      acc[part.type] = part.value;
    }
    return acc;
  }, {});
};

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

/**
 * Convierte una fecha a UTC y devuelve un string ISO UTC para almacenamiento.
 */
export const toUTC = (date: Date | string | number): string => {
  const parsed = parseDateInput(date);
  return parsed.toISOString();
};

/**
 * Convierte una fecha UTC a la zona local `America/La_Paz`.
 * Devuelve un string legible para presentación y logging.
 */
export const toLocal = (date: Date | string | number): string => {
  const parsed = parseDateInput(date);
  const parts = getTimeZoneParts(parsed, TIME_ZONE);

  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
};

/**
 * Formatea una fecha en la zona `America/La_Paz` usando un patrón opcional.
 */
export const formatLocal = (date: Date | string | number, format = DEFAULT_LOCAL_FORMAT): string => {
  const parsed = parseDateInput(date);
  const parts = getTimeZoneParts(parsed, TIME_ZONE);

  return format
    .replace(/yyyy/g, parts.year)
    .replace(/MM/g, parts.month)
    .replace(/dd/g, parts.day)
    .replace(/HH/g, parts.hour)
    .replace(/mm/g, parts.minute)
    .replace(/ss/g, parts.second);
};

/**
 * Retorna la hora actual en America/La_Paz como string formateado.
 */
export const getCurrentTime = (): string => {
  return formatLocal(new Date());
};

/**
 * Convierte una fecha dada a America/La_Paz y devuelve un string formateado.
 */
export const toLaPazTime = (date: Date | string | number): string => {
  return formatLocal(date);
};

/**
 * Alias para formatear timestamps en America/La_Paz.
 */
export const formatTimestamp = (date: Date | string | number, format = DEFAULT_LOCAL_FORMAT): string => {
  return formatLocal(date, format);
};
