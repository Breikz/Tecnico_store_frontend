export function getBookingHours(date, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return []

  const day = new Date(`${date}T12:00:00-05:00`).getUTCDay()
  const opening = day === 0 ? 11 : 9
  const closing = day === 0 ? 13 : 21

  return Array.from({ length: closing - opening }, (_, index) =>
    `${String(opening + index).padStart(2, '0')}:00`)
    .filter(hour => new Date(`${date}T${hour}:00-05:00`) > now)
}
