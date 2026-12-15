import { useCallback, useEffect, useState } from 'react'

const loadingState = { status: 'loading', data: null, error: null }

export function useAsyncResource(loader) {
    const [revision, setRevision] = useState(0)
    const [result, setResult] = useState(null)

    useEffect(() => {
        const controller = new AbortController()
        let current = true

        Promise.resolve()
            .then(() => loader(controller.signal))
            .then((data) => {
                if (current) setResult({ loader, revision, status: 'success', data, error: null })
            })
            .catch((error) => {
                if (current && !controller.signal.aborted) {
                    setResult({ loader, revision, status: 'error', data: null, error })
                }
            })

        return () => {
            current = false
            controller.abort()
        }
    }, [loader, revision])

    const retry = useCallback(() => setRevision((value) => value + 1), [])
    const state = result?.loader === loader && result.revision === revision
        ? result
        : loadingState

    return { ...state, retry }
}
