import styles from './Button.module.css';

type ButtonProps = {
    text: string;
    onClick: () => void;
    title?: string;
    className?: string;
    disabled?: boolean;
    variant?: 'primary' | 'secondary' | 'danger';
}

function Button({
    text,
    onClick,
    title = '',
    className = '',
    disabled = false,
    variant = 'secondary'
}: ButtonProps)
{
    return (
        <button
            type="button"
            title={title}
            className={`${styles.button} ${styles[variant]} ${className}`}
            onClick={onClick}
            disabled={disabled}
        >
            {text}
        </button>
    );
}

export { Button };
