import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { tutors } from '../data/tutorials';
import './PostDetail.css';
export default function PostDetail() {
    const [params, setParams] = useSearchParams();
    const open = params.get('post') === 'room-change';
    const dialog = useRef(null);
    const tutor = tutors.find(t => t.name === 'Dayo Bello');
    function close() {
        setParams(current => { const next = new URLSearchParams(current); next.delete('post'); return next; }, { replace: true });
    }
    useEffect(() => {
        const element = dialog.current;
        if (!open || !element)
            return;
        element.showModal();
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { element.close(); document.body.style.overflow = previous; };
    }, [open]);
    if (!open)
        return null;
    return (<dialog ref={dialog} className="oc-post-sheet motion-dialog motion-bottom-sheet" aria-labelledby="oc-post-title" onCancel={e => { e.preventDefault(); close(); }} onClick={e => {
        if (e.target === e.currentTarget)
            close();
    }}>
        <div className="oc-post-inner">
            <button className="oc-post-handle" aria-label="Close post" onClick={close}>
                <span />
            </button>
            <header className="oc-post-author">
                {tutor?.image ? <img src={tutor.image} alt="Dayo Bello" /> : <span className="oc-post-avatar">D</span>}
                <div>
                    <strong>Dayo Bello</strong>
                    <p>CSC 201 tutor · 2h ago</p>
                </div>
                <span className="oc-post-pinned">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M8 3h8l-1 6 3 4H6l3-4-1-6ZM12 16v5" />
                    </svg>Pinned
                </span>
            </header>
            <h1 id="oc-post-title">Saturday’s class moves to ETF 2</h1>
            <p className="oc-post-copy">Same time, 4:00 PM. ETF 1 is booked for an exam, so we’re next door in ETF 2. Your pass works at the new room. Bring last week’s worksheet.</p>
            <button className="oc-post-file" type="button" onClick={() => window.alert('The worksheet is not available yet.')}>
                <img src="/brand/icons/document.svg" alt="" />
                <span>
                    <strong>Week 6 worksheet.pdf</strong>
                    <small>PDF · 240 KB</small>
                </span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3v13m-6-6 6 6 6-6M5 21h14" />
                </svg>
            </button>
            <footer>
                <Link to="/pass">Show my pass</Link>
            </footer>
        </div>
    </dialog>);
}
