import { CATEGORY_PROJECT_KEY_PREFIX } from "./threadCategories";

export const TIME_BUCKETS = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "week", label: "Last 7 days" },
  { id: "older", label: "Older" },
] as const;
export type TimeBucketId = (typeof TIME_BUCKETS)[number]["id"];

// Shares the category prefix so the row gets the virtual-folder treatment: no project actions.
const TIME_BUCKET_KEY_PREFIX = `${CATEGORY_PROJECT_KEY_PREFIX}@time/`;
export const timeBucketProjectKey = (id: TimeBucketId) => `${TIME_BUCKET_KEY_PREFIX}${id}`;
export const isTimeBucketProjectKey = (projectKey: string) =>
  projectKey.startsWith(TIME_BUCKET_KEY_PREFIX);

/** Calendar days in local time; a timestamp ahead of the clock counts as today. */
export function timeBucketFor(timestamp: number, now: number): TimeBucketId {
  if (!Number.isFinite(timestamp)) return "older";
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  if (timestamp >= day.getTime()) return "today";
  day.setDate(day.getDate() - 1);
  if (timestamp >= day.getTime()) return "yesterday";
  day.setDate(day.getDate() - 5);
  return timestamp >= day.getTime() ? "week" : "older";
}
