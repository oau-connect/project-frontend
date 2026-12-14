import assert from 'node:assert/strict'
import test from 'node:test'
import { hasCompletedIntro, INTRO_COMPLETED_KEY, markIntroCompleted } from './intro-state.js'

test('intro completion persists only its non-sensitive completion flag', () => {
    const values = new Map()
    const storage = {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
    }

    assert.equal(hasCompletedIntro(storage), false)
    assert.equal(markIntroCompleted(storage), true)
    assert.equal(values.size, 1)
    assert.equal(values.get(INTRO_COMPLETED_KEY), '1')
    assert.equal(hasCompletedIntro(storage), true)
})

test('intro flag safely degrades when browser storage is unavailable', () => {
    const storage = {
        getItem() { throw new Error('Storage disabled') },
        setItem() { throw new Error('Storage disabled') },
    }

    assert.equal(hasCompletedIntro(storage), false)
    assert.equal(markIntroCompleted(storage), false)
})
