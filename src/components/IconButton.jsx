import './IconButton.css'

const sizes = new Set(['sm', 'md', 'lg'])

export default function IconButton({
    label,
    size = 'md',
    className = '',
    type = 'button',
    children,
    ...props
}) {
    const sizeClass = sizes.has(size) ? `icon-button--${size}` : 'icon-button--md'

    return (
        <button
            {...props}
            type={type}
            className={`icon-button ${sizeClass} ${className}`.trim()}
            aria-label={label}
        >
            <span className="icon-button__content">{children}</span>
        </button>
    )
}
