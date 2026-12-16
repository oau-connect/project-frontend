import assert from 'node:assert/strict'
import test from 'node:test'
import { createTutorialService } from './tutorials.js'

test('tutorial catalogue follows the paginated authenticated API contract', async () => {
    const calls = []
    const client = {
        requestAuthenticated: async (path) => {
            calls.push(path)
            const page = Number(new URL(`http://local${path}`).searchParams.get('page'))
            return {
                items: page === 1 ? [{ id: 'one' }, { id: 'two' }] : [{ id: 'three' }],
                page,
                limit: 2,
                total: 3,
            }
        },
    }
    const service = createTutorialService(client)

    const tutorials = await service.list({ search: 'PHY 102', dayOfWeek: 3 })

    assert.deepEqual(tutorials.map(({ id }) => id), ['one', 'two', 'three'])
    assert.equal(calls.length, 2)
    assert.match(calls[0], /search=PHY\+102/)
    assert.match(calls[0], /dayOfWeek=3/)
    assert.match(calls[1], /page=2/)
})

test('tutorial details, public tutor profile and enrolled timetable use verified routes', async () => {
    const calls = []
    const client = {
        requestAuthenticated: async (path) => {
            calls.push(path)
            if (path === '/tutorials/tutorial-id') {
                return { id: 'tutorial-id', scheduleSlots: [], enrolmentStatus: 'active' }
            }
            if (path === '/tutors/tutor-id') {
                return { id: 'tutor-id', tutorials: [] }
            }
            return []
        },
    }
    const service = createTutorialService(client)

    assert.equal((await service.getDetails('tutorial-id')).enrolmentStatus, 'active')
    assert.equal((await service.getTutorProfile('tutor-id')).id, 'tutor-id')
    assert.deepEqual(await service.getStudentTimetable(), [])
    assert.deepEqual(calls, [
        '/tutorials/tutorial-id',
        '/tutors/tutor-id',
        '/me/timetable',
    ])
})

test('tutor management uses only the supported listing and mutation contracts', async () => {
    const calls = []
    const tutorial = { id: 'tutorial-id', scheduleSlots: [] }
    const service = createTutorialService({
        requestAuthenticated: async (path, options = {}) => {
            calls.push({ path, options })
            if (path === '/tutor/tutorials') return [tutorial]
            return tutorial
        },
    })
    const createPayload = {
        title: 'PHY 102',
        description: 'Mechanics',
        price_kobo: 150000,
        billing_period_days: 30,
        capacity: 24,
        schedule_slots: [],
    }

    assert.deepEqual(await service.listMine(), [tutorial])
    await service.createTutorial(createPayload)
    await service.updateTutorial('tutorial-id', { title: 'Updated title' })
    await service.publishTutorial('tutorial-id')
    await service.closeTutorial('tutorial-id')

    assert.deepEqual(calls.map(({ path, options }) => [path, options.method || 'GET']), [
        ['/tutor/tutorials', 'GET'],
        ['/tutorials', 'POST'],
        ['/tutorials/tutorial-id', 'PATCH'],
        ['/tutorials/tutorial-id/publish', 'POST'],
        ['/tutorials/tutorial-id/close', 'POST'],
    ])
    assert.deepEqual(calls[1].options.body, createPayload)
})

test('enrolment uses the actual authenticated POST response and validates checkout URL', async () => {
    const calls = []
    const service = createTutorialService({
        requestAuthenticated: async (path, options) => {
            calls.push({ path, options })
            return {
                enrolmentId: 'enrolment-id',
                paymentRequired: true,
                paymentStatus: 'pending',
                reference: 'payment-reference',
                checkoutUrl: 'https://checkout.example.test/session',
                amountKobo: 250000,
                currency: 'NGN',
            }
        },
    })

    const result = await service.startEnrolment('tutorial-id')

    assert.equal(calls[0].path, '/tutorials/tutorial-id/enrol')
    assert.equal(calls[0].options.method, 'POST')
    assert.equal(result.reference, 'payment-reference')
})

test('free enrolment returns the backend-authorized active period without a payment reference', async () => {
    const calls = []
    const service = createTutorialService({
        requestAuthenticated: async (path, options) => {
            calls.push({ path, options })
            return {
                enrolmentId: 'enrolment-id',
                paymentRequired: false,
                enrolmentStatus: 'active',
                paidUntil: '2027-01-14T12:00:00.000Z',
            }
        },
    })

    const result = await service.startEnrolment('tutorial-id')

    assert.equal(result.paymentRequired, false)
    assert.equal(result.enrolmentStatus, 'active')
    assert.equal(calls[0].options.method, 'POST')
})

test('enrolment rejects unsafe checkout destinations and malformed response contracts', async () => {
    const unsafe = createTutorialService({
        requestAuthenticated: async () => ({
            enrolmentId: 'enrolment-id',
            paymentRequired: true,
            reference: 'payment-reference',
            checkoutUrl: 'javascript:alert(1)',
            amountKobo: 250000,
            currency: 'NGN',
        }),
    })
    const malformed = createTutorialService({
        requestAuthenticated: async () => ({
            enrolmentId: 'enrolment-id',
            paymentRequired: false,
            enrolmentStatus: 'pending',
            paidUntil: null,
        }),
    })
    const missingServerAmount = createTutorialService({
        requestAuthenticated: async () => ({
            enrolmentId: 'enrolment-id',
            paymentRequired: true,
            reference: 'payment-reference',
            checkoutUrl: 'https://checkout.example.test/session',
            currency: 'NGN',
        }),
    })

    await assert.rejects(unsafe.startEnrolment('tutorial-id'), /insecure checkout URL/)
    await assert.rejects(malformed.startEnrolment('tutorial-id'), /supported API structure/)
    await assert.rejects(missingServerAmount.startEnrolment('tutorial-id'), /supported checkout details/)
})
