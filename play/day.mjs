// Days and weeks of the games, in Indian time.
export const istDay = (t = Date.now()) => new Date(t + 198e5).toISOString().slice(0, 10);
export const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
export const weekStart = (day) => addDays(day, -((new Date(day).getUTCDay() + 6) % 7)); // Monday
