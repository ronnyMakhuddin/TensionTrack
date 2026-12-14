export const APP_TZ = "Asia/Jakarta";

type D = string | number | Date;

function fmt(d: D, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("id-ID", { timeZone: APP_TZ, ...opts }).format(new Date(d));
}

export const fmtDate = (d: D) => fmt(d, { day: "numeric", month: "short", year: "numeric" });
export const fmtDay = (d: D) => fmt(d, { day: "numeric", month: "short" });
export const fmtWeekday = (d: D) => fmt(d, { weekday: "short" });
export const fmtTime = (d: D) => fmt(d, { hour: "2-digit", minute: "2-digit" });
export const fmtDateTime = (d: D) => `${fmtDate(d)}, ${fmtTime(d)}`;
export const fmtLongDate = (d: D) => fmt(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** YYYY-MM-DD di zona waktu aplikasi */
export function dayKey(d: D) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: APP_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d));
  return parts;
}

export function relativeTime(d: D) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return "baru saja";
  if (m < 60) return `${m} menit lalu`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const days = Math.round(h / 24);
  if (days < 7) return `${days} hari lalu`;
  return fmtDate(d);
}

export function greeting(now = new Date()) {
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: APP_TZ, hour: "numeric", hour12: false }).format(now));
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

/** Hari dalam minggu (0=Minggu) di zona waktu aplikasi */
export function weekdayIndex(now = new Date()) {
  const w = new Intl.DateTimeFormat("en-US", { timeZone: APP_TZ, weekday: "short" }).format(now);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(w);
}
