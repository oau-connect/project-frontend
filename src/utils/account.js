const ACCOUNTS_KEY = 'oau-connect-accounts'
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

export function getCurrentAccount(role, userId) {
    if (typeof userId !== 'string' || !userId) return null
    return getAccounts().find((account) =>
        account.role === role && account.userId === userId
    ) || null
}

export function getUser(role, userId) {
    const user = getCurrentAccount(role, userId)
    if (!user) return null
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

export function updateAccount(role, changes, userId) {
    const account = getCurrentAccount(role, userId)
    if (!account) return false

    saveAccounts(getAccounts().map((item) =>
        item.userId === userId && item.role === role ? { ...item, ...changes } : item
    ))
    return true
}
