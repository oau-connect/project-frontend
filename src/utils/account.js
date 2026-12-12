// Temporary accounts, saved in this browser only.
// The backend must replace this file: localStorage is not secure.

const ACCOUNTS_KEY = 'oau-connect-accounts'

// Shown when nobody has signed up or logged in
const demoUsers = {
    student: { firstName: 'Tolu', lastName: 'Adeyemi', level: '200L', department: 'Computer Science', matric: 'CSC/2024/118' },
    tutor: { firstName: 'Dayo', lastName: 'Bello', department: '400L Computer Science' },
}

// Remembers who is logged in, separately for students and tutors
const currentKey = (role) => `oau-connect-current-${role}`

function getAccounts() {
    try {
        return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || []
    } catch {
        return []
    }
}

function saveAccounts(accounts) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

// Turns the password into a fingerprint, so the real one is never saved.
// Browsers only allow this on localhost or https.
async function hashPassword(password) {
    const bytes = new TextEncoder().encode(password)
    const hash = await crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

// "0801 234 5678" and "801 234 5678" count as the same number
const cleanPhone = (phone) => phone.replace(/\D/g, '').slice(-10)

export function getCurrentAccount(role) {
    const email = localStorage.getItem(currentKey(role))
    return getAccounts().find((account) => account.role === role && account.email === email)
}

// The person to show on screen: the logged-in one, or the demo person
export function getUser(role) {
    const user = getCurrentAccount(role) || demoUsers[role]
    const name = `${user.firstName} ${user.lastName}`.trim()
    return { ...user, name }
}

export async function createAccount({ password, ...details }) {
    const accounts = getAccounts()
    const email = details.email.trim().toLowerCase()

    if (accounts.some((account) => account.email === email)) return false

    const account = { ...details, email, phone: cleanPhone(details.phone), passwordHash: await hashPassword(password) }
    saveAccounts([...accounts, account])
    localStorage.setItem(currentKey(account.role), email)
    sessionStorage.removeItem('oc-home-welcome') // greet the new person again
    return true
}

export async function logIn(emailOrPhone, password) {
    const text = emailOrPhone.trim().toLowerCase()
    const passwordHash = await hashPassword(password)

    const account = getAccounts().find((item) =>
        (item.email === text || (!text.includes('@') && item.phone === cleanPhone(text))) &&
        item.passwordHash === passwordHash
    )

    if (account) localStorage.setItem(currentKey(account.role), account.email)
    return account
}

export function logOut(role) {
    localStorage.removeItem(currentKey(role))
}

// Adds details (faculty, matric, bio...) to the logged-in account
export function updateAccount(role, changes) {
    let account = getCurrentAccount(role)

    // Opened the setup page without signing up: make a guest account
    if (!account) {
        account = { ...demoUsers[role], role, email: `guest-${role}` }
        saveAccounts([...getAccounts().filter((item) => item.email !== account.email), account])
        localStorage.setItem(currentKey(role), account.email)
    }

    saveAccounts(getAccounts().map((item) =>
        item.email === account.email ? { ...item, ...changes } : item
    ))
}
