import assert from 'node:assert/strict'
import test from 'node:test'
import {
    cancelOperationOnSignal,
    createAuthOperationManager,
} from './auth-operations.js'

test('starting a newer operation aborts and invalidates the previous operation', () => {
    const manager = createAuthOperationManager()
    const previous = manager.start()
    const current = manager.start()

    assert.equal(previous.controller.signal.aborted, true)
    assert.equal(manager.isCurrent(previous), false)
    assert.equal(manager.isCurrent(current), true)
    assert.equal(manager.finish(previous), false)
    assert.equal(manager.isCurrent(current), true)
})

test('cancelling the current operation aborts it and prevents later completion', () => {
    const manager = createAuthOperationManager()
    const operation = manager.start()

    assert.equal(manager.cancel(operation), true)
    assert.equal(operation.controller.signal.aborted, true)
    assert.equal(manager.isCurrent(operation), false)
    assert.equal(manager.finish(operation), false)
})

test('cancelling a stale operation cannot affect the newer operation', () => {
    const manager = createAuthOperationManager()
    const stale = manager.start()
    const current = manager.start()

    assert.equal(manager.cancel(stale), false)
    assert.equal(manager.isCurrent(current), true)
    assert.equal(current.controller.signal.aborted, false)
})

test('an external abort cancels the current operation once', () => {
    const manager = createAuthOperationManager()
    const operation = manager.start()
    const caller = new AbortController()
    let cancellations = 0
    const removeAbortListener = cancelOperationOnSignal(
        manager,
        operation,
        caller.signal,
        () => { cancellations += 1 },
    )

    caller.abort()
    caller.abort()

    assert.equal(operation.controller.signal.aborted, true)
    assert.equal(manager.isCurrent(operation), false)
    assert.equal(cancellations, 1)
    removeAbortListener()
})

test('an already-aborted external signal cancels before adapter work starts', () => {
    const manager = createAuthOperationManager()
    const operation = manager.start()
    const caller = new AbortController()
    caller.abort()
    let cancellations = 0

    cancelOperationOnSignal(manager, operation, caller.signal, () => { cancellations += 1 })

    assert.equal(operation.controller.signal.aborted, true)
    assert.equal(manager.isCurrent(operation), false)
    assert.equal(cancellations, 1)
})
