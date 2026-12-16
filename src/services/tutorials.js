import { sessionAdapter } from '../auth/session-adapter.js'

const PAGE_SIZE = 100

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function appendQueryParams(params, filters) {
    if (filters.search?.trim()) params.set('search', filters.search.trim())
    if (filters.courseCode) params.set('courseCode', filters.courseCode)
    if (filters.dayOfWeek !== undefined && filters.dayOfWeek !== null) {
        params.set('dayOfWeek', String(filters.dayOfWeek))
    }
    if (filters.minPrice !== undefined && filters.minPrice !== null) {
        params.set('minPrice', String(filters.minPrice))
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== null) {
        params.set('maxPrice', String(filters.maxPrice))
    }
}

function requireTutorialPage(data) {
    if (!isRecord(data) || !Array.isArray(data.items) ||
        !Number.isInteger(data.total) || data.total < 0 ||
        !Number.isInteger(data.page) || !Number.isInteger(data.limit)) {
        throw new TypeError('The tutorials response did not match the supported API structure.')
    }
    return data
}

function requireTutorTutorials(data) {
    if (!Array.isArray(data) || data.some((tutorial) =>
        !isRecord(tutorial) || typeof tutorial.id !== 'string' || !Array.isArray(tutorial.scheduleSlots))) {
        throw new TypeError('The tutor tutorials response did not match the supported API structure.')
    }
    return data
}

function requireTutorTutorial(data) {
    if (!isRecord(data) || typeof data.id !== 'string' || !Array.isArray(data.scheduleSlots)) {
        throw new TypeError('The tutorial response did not match the supported API structure.')
    }
    return data
}

export function createTutorialService(client = sessionAdapter) {
    async function list(filters = {}, { signal } = {}) {
        const allItems = []
        let page = 1
        let hasMore = true

        while (hasMore) {
            const params = new URLSearchParams()
            appendQueryParams(params, filters)
            params.set('page', String(page))
            params.set('limit', String(PAGE_SIZE))
            const result = requireTutorialPage(await client.requestAuthenticated(
                `/tutorials?${params.toString()}`,
                { signal },
            ))
            allItems.push(...result.items)
            hasMore = allItems.length < result.total && result.items.length > 0
            page += 1
        }

        return allItems
    }

    async function getDetails(id, { signal } = {}) {
        if (typeof id !== 'string' || !id) throw new TypeError('A tutorial ID is required.')
        const data = await client.requestAuthenticated(`/tutorials/${encodeURIComponent(id)}`, { signal })
        if (!isRecord(data) || typeof data.id !== 'string' || !Array.isArray(data.scheduleSlots)) {
            throw new TypeError('The tutorial details response did not match the supported API structure.')
        }
        return data
    }

    async function getTutorProfile(id, { signal } = {}) {
        if (typeof id !== 'string' || !id) throw new TypeError('A tutor ID is required.')
        const data = await client.requestAuthenticated(`/tutors/${encodeURIComponent(id)}`, { signal })
        if (!isRecord(data) || typeof data.id !== 'string' || !Array.isArray(data.tutorials)) {
            throw new TypeError('The tutor profile response did not match the supported API structure.')
        }
        return data
    }

    async function getStudentTimetable({ signal } = {}) {
        const data = await client.requestAuthenticated('/me/timetable', { signal })
        if (!Array.isArray(data)) {
            throw new TypeError('The timetable response did not match the supported API structure.')
        }
        return data
    }

    async function listMine({ signal } = {}) {
        return requireTutorTutorials(await client.requestAuthenticated('/tutor/tutorials', { signal }))
    }

    async function createTutorial(input, { signal } = {}) {
        const data = await client.requestAuthenticated('/tutorials', {
            method: 'POST',
            body: input,
            signal,
        })
        return requireTutorTutorial(data)
    }

    async function updateTutorial(id, input, { signal } = {}) {
        if (typeof id !== 'string' || !id) throw new TypeError('A tutorial ID is required.')
        const data = await client.requestAuthenticated(`/tutorials/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            body: input,
            signal,
        })
        return requireTutorTutorial(data)
    }

    async function publishTutorial(id, { signal } = {}) {
        if (typeof id !== 'string' || !id) throw new TypeError('A tutorial ID is required.')
        const data = await client.requestAuthenticated(`/tutorials/${encodeURIComponent(id)}/publish`, {
            method: 'POST',
            signal,
        })
        return requireTutorTutorial(data)
    }

    async function closeTutorial(id, { signal } = {}) {
        if (typeof id !== 'string' || !id) throw new TypeError('A tutorial ID is required.')
        const data = await client.requestAuthenticated(`/tutorials/${encodeURIComponent(id)}/close`, {
            method: 'POST',
            signal,
        })
        return requireTutorTutorial(data)
    }

    async function startEnrolment(id, { signal } = {}) {
        if (typeof id !== 'string' || !id) throw new TypeError('A tutorial ID is required.')
        const data = await client.requestAuthenticated(`/tutorials/${encodeURIComponent(id)}/enrol`, {
            method: 'POST',
            signal,
        })
        if (!isRecord(data) || typeof data.enrolmentId !== 'string' ||
            typeof data.paymentRequired !== 'boolean') {
            throw new TypeError('The enrolment response did not contain the supported checkout details.')
        }
        if (!data.paymentRequired) {
            if (data.enrolmentStatus !== 'active' || typeof data.paidUntil !== 'string' ||
                !Number.isFinite(Date.parse(data.paidUntil))) {
                throw new TypeError('The free enrolment response did not match the supported API structure.')
            }
            return data
        }
        if (typeof data.reference !== 'string' ||
            typeof data.checkoutUrl !== 'string' ||
            !Number.isSafeInteger(data.amountKobo) ||
            data.amountKobo <= 0 ||
            data.currency !== 'NGN') {
            throw new TypeError('The paid enrolment response did not contain the supported checkout details.')
        }

        let checkoutUrl
        try {
            checkoutUrl = new URL(data.checkoutUrl)
        } catch {
            throw new TypeError('The API returned an invalid checkout URL.')
        }
        if (!['https:', 'http:'].includes(checkoutUrl.protocol) ||
            (checkoutUrl.protocol === 'http:' &&
                !['localhost', '127.0.0.1'].includes(checkoutUrl.hostname))) {
            throw new TypeError('The API returned an insecure checkout URL.')
        }
        return data
    }

    return Object.freeze({
        list,
        getDetails,
        getTutorProfile,
        getStudentTimetable,
        listMine,
        createTutorial,
        updateTutorial,
        publishTutorial,
        closeTutorial,
        startEnrolment,
    })
}

export const tutorialService = createTutorialService()
