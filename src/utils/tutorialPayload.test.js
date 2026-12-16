import assert from 'node:assert/strict'
import test from 'node:test'
import { buildTutorialPayload, validateTutorialForm } from './tutorialPayload.js'

const form = {
    title: '  PHY 102  ',
    description: ' Mechanics ',
    courseCode: ' PHY102 ',
    priceNaira: '125.50',
    billingPeriodDays: '30',
    capacity: '24',
    scheduleSlots: [{
        dayOfWeek: '2',
        startTime: '09:00',
        endTime: '10:30',
        location: ' ETF 2 ',
    }],
}

test('tutorial form converts only supported fields to the backend create contract', () => {
    assert.deepEqual(buildTutorialPayload(form), {
        title: 'PHY 102',
        description: 'Mechanics',
        course_code: 'PHY102',
        price_kobo: 12550,
        billing_period_days: 30,
        capacity: 24,
        schedule_slots: [{
            day_of_week: 2,
            start_time: '09:00',
            end_time: '10:30',
            location: 'ETF 2',
        }],
    })
})

test('tutorial update clears optional course code and no-limit capacity without inventing fields', () => {
    const payload = buildTutorialPayload({
        ...form,
        courseCode: ' ',
        capacity: '',
        scheduleSlots: [],
    }, true)

    assert.equal(payload.course_code, null)
    assert.equal(payload.capacity, null)
    assert.deepEqual(payload.schedule_slots, [])
    assert.equal('semester' in payload, false)
    assert.equal('cover' in payload, false)
})

test('tutorial form converts decimal naira to exact kobo', () => {
    assert.equal(buildTutorialPayload({ ...form, priceNaira: '0.29' }).price_kobo, 29)
})

test('free tutorials keep the backend price at zero and retain their access period', () => {
    const payload = buildTutorialPayload({
        ...form,
        tutorialType: 'free',
        priceNaira: '0',
    })

    assert.equal(payload.price_kobo, 0)
    assert.equal(payload.billing_period_days, 30)
})

test('tutorial form validation rejects incomplete and invalid schedules and prices', () => {
    assert.match(validateTutorialForm({ ...form, priceNaira: '125.999' }), /price/)
    assert.match(validateTutorialForm({
        ...form,
        scheduleSlots: [{ ...form.scheduleSlots[0], location: '' }],
    }), /Complete each schedule/)
    assert.match(validateTutorialForm({
        ...form,
        scheduleSlots: [{ ...form.scheduleSlots[0], endTime: '08:00' }],
    }), /later than start time/)
    assert.equal(validateTutorialForm(form), '')
})
