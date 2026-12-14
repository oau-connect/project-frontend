import assert from 'node:assert/strict'
import test from 'node:test'
import {
    getUserStorageKey,
    readUserStorage,
    removeUserStorage,
    writeUserStorage,
} from './scopedStorage.js'

function createStorage(initial = {}) {
    const values = new Map(Object.entries(initial))
    return {
        getItem(key) {
            return values.has(key) ? values.get(key) : null
        },
        setItem(key, value) {
            values.set(key, value)
        },
        removeItem(key) {
            values.delete(key)
        },
    }
}

test('prototype storage is isolated by authenticated backend user id', () => {
    const storage = createStorage({
        'oau-connect-bookings': JSON.stringify([{ id: 'legacy-global' }]),
    })

    writeUserStorage('bookings', 'user-a', [{ id: 'booking-a' }], storage)
    writeUserStorage('bookings', 'user-b', [{ id: 'booking-b' }], storage)

    assert.deepEqual(readUserStorage('bookings', 'user-a', [], storage), [{ id: 'booking-a' }])
    assert.deepEqual(readUserStorage('bookings', 'user-b', [], storage), [{ id: 'booking-b' }])
    assert.deepEqual(readUserStorage('bookings', null, [], storage), [])
})

test('user storage keys encode identity and deletion is scoped to one user', () => {
    const storage = createStorage()
    const firstUserKey = getUserStorageKey('drafts', 'user/a')
    writeUserStorage('drafts', 'user/a', [{ id: 'draft-a' }], storage)
    writeUserStorage('drafts', 'user-b', [{ id: 'draft-b' }], storage)

    removeUserStorage('drafts', 'user/a', storage)

    assert.equal(firstUserKey, 'oau-connect:user:user%2Fa:drafts')
    assert.deepEqual(readUserStorage('drafts', 'user/a', [], storage), [])
    assert.deepEqual(readUserStorage('drafts', 'user-b', [], storage), [{ id: 'draft-b' }])
    assert.throws(() => writeUserStorage('drafts', null, [], storage), /authenticated user/)
})
