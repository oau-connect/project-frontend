export function createAuthOperationManager() {
    let operationId = 0
    let activeOperation = null

    return {
        start() {
            const previousOperation = activeOperation
            operationId += 1
            activeOperation = null
            previousOperation?.controller.abort()

            const operation = {
                id: operationId,
                controller: new AbortController(),
            }
            activeOperation = operation
            return operation
        },

        isCurrent(operation) {
            return operationId === operation.id && activeOperation === operation
        },

        finish(operation) {
            if (!this.isCurrent(operation)) return false
            activeOperation = null
            return true
        },

        cancel(operation, reason) {
            if (!this.isCurrent(operation)) return false
            operationId += 1
            activeOperation = null
            operation.controller.abort(reason)
            return true
        },

        cancelActive(reason) {
            if (!activeOperation) return false
            return this.cancel(activeOperation, reason)
        },
    }
}

export function cancelOperationOnSignal(manager, operation, signal, onCancel) {
    if (!signal) return () => {}

    let isCleanedUp = false
    const cleanup = () => {
        if (isCleanedUp) return
        isCleanedUp = true
        signal.removeEventListener('abort', handleAbort)
        operation.controller.signal.removeEventListener('abort', cleanup)
    }
    const handleAbort = () => {
        if (manager.cancel(operation, signal.reason)) {
            onCancel()
        } else {
            cleanup()
        }
    }

    operation.controller.signal.addEventListener('abort', cleanup, { once: true })
    if (signal.aborted) {
        handleAbort()
    } else {
        signal.addEventListener('abort', handleAbort, { once: true })
    }

    return cleanup
}
