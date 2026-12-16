import { useCallback, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { InlineErrorState, TutorialCardsSkeleton } from '../../components/AsyncState'
import { useAsyncResource } from '../../hooks/useAsyncResource'
import { payoutService } from '../../services/payout.js'
import './PayoutSettings.css'

function tutorialReturnPath(tutorialId) {
    return tutorialId
        ? `/tutor/tutorials?manage=${encodeURIComponent(tutorialId)}`
        : '/tutor/account'
}

export default function PayoutSettings() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const tutorialId = searchParams.get('tutorialId')
    const returnPath = tutorialReturnPath(tutorialId)
    const loadAccount = useCallback((signal) => payoutService.getAccount({ signal }), [])
    const resource = useAsyncResource(loadAccount)
    const [form, setForm] = useState(null)
    const [savedAccount, setSavedAccount] = useState(null)
    const [saving, setSaving] = useState(false)
    const [formError, setFormError] = useState('')
    const [notice, setNotice] = useState('')

    async function submit(event) {
        event.preventDefault()
        if (saving) return

        setSaving(true)
        setFormError('')
        setNotice('')
        try {
            const result = await payoutService.saveAccount({
                bank_code: formValues.bankCode.trim(),
                account_number: formValues.accountNumber.trim(),
                account_name: formValues.accountName.trim(),
            })
            setSavedAccount(result)
            setForm({ ...formValues, accountNumber: '' })
            setNotice('Payout details saved. Account ownership has not been verified.')
        } catch (error) {
            setFormError(error?.message || 'Payout details could not be saved. Please try again.')
        } finally {
            setSaving(false)
        }
    }

    if (resource.status === 'loading') {
        return (
            <section className="payout-settings" aria-busy="true">
                <span className="visually-hidden" role="status">Loading payout settings</span>
                <TutorialCardsSkeleton count={2} />
            </section>
        )
    }

    if (resource.status === 'error') {
        return (
            <section className="payout-settings">
                <h1>Payout account</h1>
                <InlineErrorState
                    message={resource.error?.message || 'Payout settings could not be loaded.'}
                    onRetry={resource.retry}
                />
            </section>
        )
    }

    const account = savedAccount || resource.data
    const formValues = form || {
        bankCode: account.bankCode || '',
        accountNumber: '',
        accountName: account.accountName || '',
    }

    return (
        <section className="payout-settings motion-page">
            <header className="payout-settings-heading">
                <button className="payout-back" type="button" onClick={() => navigate(returnPath)}>
                    <img src="/brand/icons/chevron-left.svg" alt="" />
                    <span>{tutorialId ? 'Return to tutorial' : 'Back to profile'}</span>
                </button>
                <p>Payments</p>
                <h1>Payout account</h1>
                <p className="payout-settings-intro">
                    Add the account details where tutorial payments are intended to go.
                </p>
            </header>

            <section className="payout-account-status" aria-label="Payout account status">
                <span className={`payout-status-indicator ${account.configured ? 'is-saved' : ''}`} aria-hidden="true" />
                <div>
                    <strong>{account.configured ? 'Details saved' : 'No payout account saved'}</strong>
                    {account.configured && (
                        <p>
                            {account.accountName} · Bank code {account.bankCode} · Account {account.accountNumberMasked}
                        </p>
                    )}
                    <small>Account-name verification is not supported. Saved details are not marked as verified.</small>
                </div>
            </section>

            {!account.splitPaymentsEnabled && (
                <p className="payout-settings-note" role="note">
                    Payment splitting is currently disabled. Saving these details does not verify a provider payout setup or confirm that funds can be routed.
                </p>
            )}

            <form className="payout-settings-form" onSubmit={submit}>
                <div className="payout-settings-section-title">
                    <img src="/brand/icons/cash.svg" alt="" />
                    <div>
                        <h2>Bank details</h2>
                        <p>Use details belonging to your own account.</p>
                    </div>
                </div>

                <label>
                    Bank code
                    <input
                        required
                        autoComplete="off"
                        value={formValues.bankCode}
                        onChange={(event) => {
                            setForm({ ...formValues, bankCode: event.target.value })
                            setFormError('')
                            setNotice('')
                        }}
                        placeholder="Enter your bank code"
                        maxLength={32}
                    />
                    <small>A bank catalogue is not available yet. Use the bank code supplied by your bank.</small>
                </label>

                <label>
                    Account number
                    <input
                        required
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        pattern="[0-9]{10}"
                        maxLength={10}
                        value={formValues.accountNumber}
                        onChange={(event) => {
                            setForm({ ...formValues, accountNumber: event.target.value.replace(/\D/g, '') })
                            setFormError('')
                            setNotice('')
                        }}
                        placeholder={account.accountNumberMasked ? 'Enter all 10 digits to replace' : '10-digit account number'}
                        aria-describedby="payout-account-number-help"
                    />
                    <small id="payout-account-number-help">For privacy, the saved account number is masked. Re-enter all 10 digits when saving or updating.</small>
                </label>

                <label>
                    Account holder name
                    <input
                        required
                        autoComplete="name"
                        value={formValues.accountName}
                        onChange={(event) => {
                            setForm({ ...formValues, accountName: event.target.value })
                            setFormError('')
                            setNotice('')
                        }}
                        placeholder="Enter the account holder name"
                        minLength={2}
                        maxLength={120}
                    />
                    <small>This name is saved as entered and is not independently verified.</small>
                </label>

                {formError && <p className="payout-settings-message is-error" role="alert">{formError}</p>}
                {notice && <p className="payout-settings-message is-success" role="status">{notice}</p>}

                <footer className="payout-settings-actions">
                    <Link className="payout-button payout-button--secondary" to={returnPath}>Cancel</Link>
                    <button className="payout-button payout-button--primary" type="submit" disabled={saving}>
                        {saving ? 'Saving…' : account.configured ? 'Update details' : 'Save details'}
                    </button>
                </footer>
            </form>

            {notice && tutorialId && (
                <Link className="payout-return-link" to={returnPath}>Return to your tutorial draft</Link>
            )}
        </section>
    )
}
