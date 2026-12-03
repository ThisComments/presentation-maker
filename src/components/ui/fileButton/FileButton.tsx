import { useRef, useCallback } from 'react';
import type { ChangeEvent } from 'react';
import { Button } from '../button/Button.js';
import styles from './FileButton.module.css';

type FileButtonProps = {
    text: string;
    accept: string;
    disabled?: boolean;
    onSelect: (file: File) => void;
}

function FileButton({ 
    text, 
    accept,
    disabled = false,
    onSelect
}: FileButtonProps)
{
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleButtonClick = useCallback(() => {
        fileInputRef.current?.click();
    }, []);

    const handleFileChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';

        if (file)
        {
            onSelect(file);
        }
    }, [onSelect]);

    return (
        <div className={styles.wrapper}>
            <Button
                text={text}
                disabled={disabled}
                onClick={handleButtonClick}
            />
            <input
                ref={fileInputRef}
                className={styles.input}
                type="file"
                accept={accept}
                disabled={disabled}
                onChange={handleFileChange}
            />
        </div>
    );
}

export { FileButton };