const MORNING_OPEN = 9 * 60 + 30;
const MORNING_CLOSE = 13 * 60;
const EVENING_OPEN = 17 * 60 + 30;
const EVENING_CLOSE = 22 * 60;

export function getAvailableSlots(
    dateStr: string,
    durationMinutes: number,
    existingAppointments : { start: Date; end: Date }[]
): string[] {
    const slots: string[] = [];
    const now = new Date();
    const targetDate = new Date(dateStr + 'T00:00:00');
    const slotInterval = 30;
    const timeRanges = [
        { start: MORNING_OPEN, end: MORNING_CLOSE },
        { start: EVENING_OPEN, end: EVENING_CLOSE }
    ];

    for (const range of timeRanges) {
        let currentMin = range.start;
        while (currentMin + durationMinutes <= range.end) {
            const slotStart = new Date(targetDate);
            slotStart.setHours(Math.floor(currentMin / 60), currentMin % 60, 0, 0);

            const slotEnd = new Date(slotStart);
            slotEnd.setMinutes(slotEnd.getMinutes() + durationMinutes);

            const isPast = slotStart.getTime() <= now.getTime();

            if (!isPast) {
                const isOverlapping = existingAppointments.some(appt => {
                    return slotStart < appt.end && slotEnd > appt.start;
                });


                if (!isOverlapping) {
                    const hoursStr = String(slotStart.getHours()).padStart(2, '0');
                    const minsStr = String(slotStart.getMinutes()).padStart(2, '0');
                    slots.push(`${hoursStr}:${minsStr}`);
                }
            }

            currentMin += slotInterval;
        }
    }

    return slots;
}