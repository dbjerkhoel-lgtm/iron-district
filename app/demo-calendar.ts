// Event dates and the fictional ledger use the visitor's local calendar.
// Use UTC only for arithmetic on date-only strings so DST never skips a day.
const dayMs = 86_400_000;

export function localDate(now = new Date()) {
  return [String(now.getFullYear()).padStart(4, "0"),
    String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

export function addDays(day: string, count: number) {
  return new Date(Date.parse(day) + count * dayMs).toISOString().slice(0, 10);
}

export function nextMonth(day: string) {
  const date = new Date(day);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 2, 0));
  last.setUTCDate(Math.min(date.getUTCDate(), last.getUTCDate()));
  return last.toISOString().slice(0, 10);
}

type EventDate = {
  date: string;
  eventStatus: "Upcoming" | "Completed" | "Cancelled";
  keepUpcoming?: boolean;
};

export function eventTiming(event: EventDate, today: string) {
  if (event.eventStatus !== "Upcoming" || event.keepUpcoming) return event.eventStatus;
  if (!today || !event.date) return "";
  return event.date < today ? "Past" : "Upcoming";
}

export function eventGroup(event: EventDate, today: string) {
  const timing = eventTiming(event, today);
  return timing === "Past" || timing === "Completed" ? "Past" : timing;
}

export function defaultRoom(programId: string) {
  if (programId === "boxing") return "Boxing Ring";
  if (programId === "strength") return "Strength Floor";
  return "Main Mat";
}

export function reportWindow(today: string, range: string, customStart = "", customEnd = "") {
  if (range === "custom") return {start: customStart, end: customEnd};
  const start = range === "month" ? today.slice(0, 8) + "01"
    : addDays(today, range === "today" ? 0 : range === "7" ? -6 : -29);
  return {start, end: today};
}

type Entry = {date: string; kind: "Payment" | "Refund"; amount: number; status: string};

// Keep one column per day for preset periods. Group only longer custom ranges.
export function revenueTrend(entries: Entry[], start: string, end: string) {
  const span = 1 + (Date.parse(end) - Date.parse(start)) / dayMs;
  if (!Number.isFinite(span) || span < 1) return [];
  const step = Math.ceil(span / 31);
  const columns = Array.from({length: Math.ceil(span / step)}, (_, i) => ({
    date: addDays(start, i * step),
    through: addDays(start, Math.min(span, (i + 1) * step) - 1),
    cents: 0
  }));
  for (const entry of entries) {
    if (entry.status !== "Succeeded" || entry.date < start || entry.date > end) continue;
    const index = Math.floor((Date.parse(entry.date) - Date.parse(start)) / dayMs / step);
    if (columns[index]) columns[index].cents += Math.round(entry.amount * 100) * (entry.kind === "Refund" ? -1 : 1);
  }
  return columns.map(({date, through, cents}) => ({date, through, net: cents / 100}));
}
