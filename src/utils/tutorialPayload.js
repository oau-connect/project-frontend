export function validateTutorialForm(form) {
    if (!form.title.trim()) return 'Enter a tutorial title.'
    if (!form.description.trim()) return 'Enter a tutorial description.'
    if (form.courseCode.trim().length > 30) return 'Course code must be 30 characters or fewer.'
    if (!/^\d+(\.\d{1,2})?$/.test(form.priceNaira.trim())) {
        return 'Enter a valid price with no more than two decimal places. Use zero only for a free tutorial.'
    }
    if (!Number.isSafeInteger(toKobo(form.priceNaira))) return 'Price is too large.'
    if (!Number.isSafeInteger(Number(form.billingPeriodDays)) || Number(form.billingPeriodDays) < 1) {
        return 'Access period must be a positive number of days.'
    }
    if (form.capacity && (!Number.isSafeInteger(Number(form.capacity)) || Number(form.capacity) < 1)) {
        return 'Capacity must be a positive whole number or left blank for no limit.'
    }
    for (const slot of form.scheduleSlots) {
        if (slot.dayOfWeek === '' || !slot.startTime || !slot.endTime || !slot.location.trim()) {
            return 'Complete each schedule time and venue, or remove the incomplete schedule.'
        }
        if (slot.startTime >= slot.endTime) return 'Schedule end time must be later than start time.'
    }
    return ''
}

export function buildTutorialPayload(form, isUpdate = false) {
    const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        price_kobo: toKobo(form.priceNaira),
        billing_period_days: Number(form.billingPeriodDays),
        capacity: form.capacity ? Number(form.capacity) : null,
        schedule_slots: form.scheduleSlots.map((slot) => ({
            day_of_week: Number(slot.dayOfWeek),
            start_time: slot.startTime,
            end_time: slot.endTime,
            location: slot.location.trim(),
        })),
    }
    if (form.courseCode.trim()) payload.course_code = form.courseCode.trim()
    else if (isUpdate) payload.course_code = null
    return payload
}

function toKobo(value) {
    const [whole, fraction = ''] = value.trim().split('.')
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}
