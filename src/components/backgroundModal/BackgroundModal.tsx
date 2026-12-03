import { useState, useEffect, useCallback } from 'react';
import type { Background } from '../../types/slide.js';
import {
    DEFAULT_COLOR,
    DEFAULT_GRADIENT_COLORS,
    DEFAULT_GRADIENT_ANGLE
} from '../../constants.js';
import { readImageFile } from '../../services/slidePropertiesService.js';
import { toColorInputValue } from '../../utils/color.js';
import { getBackgroundStyle } from '../../utils/background.js';
import { TextInput } from '../ui/textInput/TextInput.js';
import { Button } from '../ui/button/Button.js';
import { FileButton } from '../ui/fileButton/FileButton.js';
import styles from './BackgroundModal.module.css';
import { defaultBackground } from '../../types/slide.js';
import { clamp } from '../../utils/clamp.js';

type BackgroundModalProps = {
    initialBackground: Background;
    onSave: (background: Background) => void;
    onApplyToAll: (background: Background) => void;
    onClose: () => void;
}

function BackgroundModal({
    initialBackground,
    onSave,
    onApplyToAll,
    onClose
}: BackgroundModalProps)
{
    const [draft, setDraft] = useState<Background>(initialBackground);

    const initialAngle = initialBackground.type === 'gradient'
        ? initialBackground.angle
        : DEFAULT_GRADIENT_ANGLE;
    const [angleInput, setAngleInput] = useState(String(initialAngle));

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent): void
        {
            if (event.key === 'Escape')
            {
                onClose();
            }
        }

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    const colorValue = draft.type === 'color'
        ? toColorInputValue(draft.color) || DEFAULT_COLOR
        : DEFAULT_COLOR;

    const gradientColors = draft.type === 'gradient' && draft.colors.length >= 2
        ? draft.colors
        : DEFAULT_GRADIENT_COLORS;

    const gradientAngle = draft.type === 'gradient'
        ? draft.angle
        : DEFAULT_GRADIENT_ANGLE;

    function handleColorChange(color: string): void
    {
        setDraft({
            type: 'color',
            color
        });
    }

    function handleGradientColorChange(stopIndex: number, color: string): void
    {
        setDraft({
            type: 'gradient',
            colors: gradientColors.map((current, index) =>
                index === stopIndex ? color : current
            ),
            angle: gradientAngle
        });
    }

    function handleAngleChange(value: string): void
    {
        setAngleInput(value);

        const parsed = Number(value);
        if (value.trim() !== '' && Number.isFinite(parsed))
        {
            setDraft({
                type: 'gradient',
                colors: gradientColors,
                angle: clamp(parsed, 0, 360)
            });
        }
    }

    const handleImageSelect = useCallback(async (file: File): Promise<void> =>
    {
        try
        {
            const src = await readImageFile(file);
            setDraft({
                type: 'image',
                src
            });
        }
        catch (error)
        {
            window.alert(error instanceof Error ? error.message : 'Не удалось обработать изображение');
        }
    }, []);

    function handleClear(): void
    {
        setDraft(defaultBackground);
    }

    return (
        <div
            className={styles.backdrop}
            onMouseDown={event =>
            {
                if (event.target === event.currentTarget)
                {
                    onClose();
                }
            }}
        >
            <div className={styles.modal}>
                <h2 className={styles.title}>Изменить фон слайда</h2>

                <div
                    className={styles.preview}
                    style={getBackgroundStyle(draft)}
                />

                <div className={styles.controls}>
                    <label className={styles.row}>
                        <span>Сплошной цвет</span>
                        <TextInput
                            type="color"
                            value={colorValue}
                            onChange={handleColorChange}
                        />
                    </label>

                    <div className={styles.group}>
                        <span className={styles.label}>Градиент</span>
                        <div className={styles.row}>
                            <TextInput
                                type="color"
                                value={toColorInputValue(gradientColors[0]) || DEFAULT_COLOR}
                                onChange={color => handleGradientColorChange(0, color)}
                            />
                            <TextInput
                                type="color"
                                value={toColorInputValue(gradientColors[1]) || DEFAULT_COLOR}
                                onChange={color => handleGradientColorChange(1, color)}
                            />
                            <TextInput
                                type="number"
                                className={styles.angle}
                                value={angleInput}
                                onChange={handleAngleChange}
                            />
                            <span className={styles.unit}>°</span>
                        </div>
                    </div>

                    <div className={styles.extraButtons}>
                        <FileButton
                            text="Добавить фоновое изображение"
                            accept="image/*"
                            onSelect={handleImageSelect}
                        />
                        <Button
                            text="Убрать фон"
                            onClick={handleClear}
                        />
                    </div>
                </div>

                <div className={styles.actions}>
                    <Button text="Отмена" onClick={onClose} />
                    <Button
                        text="Применить ко всем"
                        onClick={() => onApplyToAll(draft)}
                    />
                    <Button
                        text="Сохранить"
                        variant="primary"
                        onClick={() => onSave(draft)}
                    />
                </div>
            </div>
        </div>
    );
}

export { BackgroundModal };