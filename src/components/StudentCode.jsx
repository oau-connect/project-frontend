import { useState } from 'react'
import './StudentCode.css'

export default function StudentCode({ studentCode }) {
    const [feedback, setFeedback] = useState('')
    async function copyCode() {
        try {
            await navigator.clipboard.writeText(studentCode)
            setFeedback('Copied')
        } catch {
            setFeedback('Select the code to copy it manually.')
        }
    }
    return (
        <section className="student-code" aria-label="Student code">
            <div className="student-code-row">
                <div><small>Student code</small><strong>{studentCode || 'Unavailable'}</strong></div>
                {studentCode && <button type="button" aria-label="Copy student code" onClick={copyCode}>Copy</button>}
            </div>
            <small>Use this code for manual attendance.</small>
            <span role="status">{feedback}</span>
        </section>
    )
}
