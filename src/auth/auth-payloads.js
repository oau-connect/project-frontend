export function createSignupPayload({
    firstName,
    lastName,
    email,
    phone,
    password,
    matriculationNumber,
    role,
}) {
    const payload = {
        email: email.trim(),
        password,
        full_name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        role,
    }

    if (phone.trim()) payload.phone = phone.trim()
    if (matriculationNumber.trim()) {
        payload.matriculation_number = matriculationNumber.trim()
    }

    return payload
}

export function createLoginPayload(identifier, password) {
    return { identifier: identifier.trim(), password }
}

export function getAuthErrorMessage(error) {
    if (error?.status === 429) {
        return 'Too many attempts. Please wait a moment and try again.'
    }
    if (error?.status === 401) {
        return 'The identifier or password is incorrect.'
    }
    if (error?.kind === 'network') {
        return 'Could not reach the service. Check your connection and try again.'
    }
    if (error?.status >= 500) {
        return 'The service is temporarily unavailable. Please try again shortly.'
    }
    return error?.message || 'We could not complete that request. Please try again.'
}
