/**
 * Adjusts task times to respect working hours (7am to 5pm)
 *
 * @param startTime Minutes from the start of the day (7am = 0 minutes)
 * @param endTime Minutes from the start of the day
 * @param baseDate Base date to calculate from
 * @returns Array of [startDate, endDate] tuples, potentially spanning multiple days
 */
export function adjustTimeOverflow(startTime: number, endTime: number, baseDate: Date): [Date, Date][] {
  // Working day is 10 hours (600 minutes) from 7am to 5pm
  const WORKING_DAY_MINUTES = 600

  // Case 1: Task fits within a single day (less than 600 minutes = 10 hours)
  if (startTime <= WORKING_DAY_MINUTES && endTime <= WORKING_DAY_MINUTES) {
    const start = new Date(baseDate)
    start.setMinutes(start.getMinutes() + startTime)

    const end = new Date(baseDate)
    end.setMinutes(end.getMinutes() + endTime)

    return [[start, end]]
  }

  // Case 2: Task starts on first day but extends to second day
  else if (startTime <= WORKING_DAY_MINUTES && endTime > WORKING_DAY_MINUTES) {
    const overflow = endTime - WORKING_DAY_MINUTES

    // First day portion (until 5pm)
    const start1 = new Date(baseDate)
    start1.setMinutes(start1.getMinutes() + startTime)

    const end1 = new Date(baseDate)
    end1.setHours(17, 0, 0, 0) // 5pm

    // Second day portion (starting at 7am)
    const start2 = new Date(baseDate)
    start2.setDate(start2.getDate() + 1)
    start2.setHours(7, 0, 0, 0) // 7am next day

    const end2 = new Date(start2)
    end2.setMinutes(end2.getMinutes() + overflow)

    return [
      [start1, end1],
      [start2, end2],
    ]
  }

  // Case 3: Task starts after first day
  else if (startTime > WORKING_DAY_MINUTES && endTime > WORKING_DAY_MINUTES) {
    const days = Math.floor(startTime / WORKING_DAY_MINUTES)
    const remainderStart = startTime % WORKING_DAY_MINUTES

    // Calculate if task extends to yet another day
    const remainderEnd = endTime - WORKING_DAY_MINUTES * (days + 1)

    if (remainderEnd > 0) {
      // Current day portion
      const start1 = new Date(baseDate)
      start1.setDate(start1.getDate() + days)
      start1.setHours(7, 0, 0, 0) // 7am
      start1.setMinutes(start1.getMinutes() + remainderStart)

      const end1 = new Date(baseDate)
      end1.setDate(end1.getDate() + days)
      end1.setHours(17, 0, 0, 0) // 5pm

      // Next day portion
      const start2 = new Date(baseDate)
      start2.setDate(start2.getDate() + days + 1)
      start2.setHours(7, 0, 0, 0) // 7am next day

      const end2 = new Date(start2)
      end2.setMinutes(end2.getMinutes() + remainderEnd)

      return [
        [start1, end1],
        [start2, end2],
      ]
    }

    // Task fits within the current day
    const remainderEndSameDay = endTime - days * WORKING_DAY_MINUTES

    const start = new Date(baseDate)
    start.setDate(start.getDate() + days)
    start.setHours(7, 0, 0, 0) // 7am
    start.setMinutes(start.getMinutes() + remainderStart)

    const end = new Date(baseDate)
    end.setDate(end.getDate() + days)
    end.setHours(7, 0, 0, 0) // 7am
    end.setMinutes(end.getMinutes() + remainderEndSameDay)

    return [[start, end]]
  }

  // Default case (should not happen with valid inputs)
  return [[new Date(baseDate), new Date(baseDate)]]
}
