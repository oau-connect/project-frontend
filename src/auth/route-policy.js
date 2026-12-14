const authEntryPaths = new Set(['/intro', '/welcome', '/splash', '/signup', '/login'])
const sharedProtectedPaths = new Set(['/tutorials', '/tutorials/details', '/notifications-setup'])

export function getRoleHomePath(role) {
    if (role === 'tutor') return '/tutor/dashboard'
    if (role === 'admin') return '/'
    return '/'
}

function isSafeInternalPath(pathname) {
    return typeof pathname === 'string' &&
        pathname.startsWith('/') &&
        !pathname.startsWith('//') &&
        !pathname.includes('\\') &&
        !authEntryPaths.has(pathname)
}

function roleCanOpenPath(role, pathname) {
    if (sharedProtectedPaths.has(pathname)) return role === 'student' || role === 'tutor'
    if (role === 'tutor') return pathname === '/tutor' || pathname.startsWith('/tutor/')
    if (role === 'student') return pathname !== '/tutor' && !pathname.startsWith('/tutor/')
    return false
}

export function getPostAuthDestination(role, from) {
    const pathname = typeof from === 'string' ? from : from?.pathname
    if (!isSafeInternalPath(pathname) || !roleCanOpenPath(role, pathname)) {
        return getRoleHomePath(role)
    }

    return {
        pathname,
        search: typeof from?.search === 'string' ? from.search : '',
        hash: typeof from?.hash === 'string' ? from.hash : '',
    }
}

export function getRootRouteDecision({ status, user }, introCompleted) {
    if (status === 'loading') return 'loading'
    if (status === 'temporarily-unavailable') return 'temporarily-unavailable'
    if (status === 'authenticated') {
        if (user?.role === 'tutor') return 'tutor'
        if (user?.role === 'student') return 'student'
        return 'unsupported-role'
    }
    return introCompleted ? 'welcome' : 'intro'
}
