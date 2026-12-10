import { useState, useEffect } from 'react';
import type { TextStyle } from '../../types/objects.js';
import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import {
    selectActiveSlideId,
    selectDraftTextStyle,
    selectSelectedTextObject,
} from '../../store/selectors.js';
import { setDraftTextStyle } from '../../store/slices/presentationSlice.js';
import { toColorInputValue } from '../../utils/color.js';
import { FONT_OPTIONS, MAX_FONT_SIZE, MIN_FONT_SIZE } from '../../constants.js';
import { clamp } from '../../utils/clamp.js';
import { Button } from '../ui/button/Button.js';
import { TextInput } from '../ui/textInput/TextInput.js';
import styles from './TextStylePanel.module.css';

function TextStylePanel()
{
    const dispatch = useAppDispatch();
    const slideId = useAppSelector(selectActiveSlideId);
    const object = useAppSelector(selectSelectedTextObject);
    const draftTextStyle = useAppSelector(selectDraftTextStyle);

    const activeDraftStyle =
        object && draftTextStyle && draftTextStyle.objectId === object.id
            ? draftTextStyle.style
            : null;

    const currentStyle = activeDraftStyle ?? object?.textStyle;

    const [fontSizeInput, setFontSizeInput] = useState(
        String(currentStyle?.fontSize ?? MIN_FONT_SIZE)
    );

    useEffect(() => {
        if (!currentStyle)
        {
            return;
        }

        setFontSizeInput(prev =>
            Number(prev) === currentStyle.fontSize && prev.trim() !== ''
                ? prev
                : String(currentStyle.fontSize)
        );
    }, [object?.id, object?.textStyle.fontSize, activeDraftStyle]);

    if (!slideId || !object || !currentStyle)
    {
        return null;
    }

    const { fontFamily, fontSize, color } = currentStyle;

    function applyStyle(newStyle: TextStyle): void
    {
        if (!slideId || !object)
        {
            return;
        }

        dispatch(
            setDraftTextStyle({
                slideId,
                objectId: object.id,
                style: newStyle,
            })
        );
    }

    function handleFontFamilyChange(newFontFamily: string): void
    {
        applyStyle({ ...currentStyle!, fontFamily: newFontFamily });
    }

    function handleFontSizeStep(delta: number): void
    {
        const newSize = Math.round(
            clamp(fontSize + delta, MIN_FONT_SIZE, MAX_FONT_SIZE)
        );

        setFontSizeInput(String(newSize));
        applyStyle({ ...currentStyle!, fontSize: newSize });
    }

    function handleFontSizeInputChange(value: string): void
    {
        setFontSizeInput(value);

        const parsed = Number(value);
        if (
            value.trim() !== '' &&
            Number.isFinite(parsed) &&
            parsed >= MIN_FONT_SIZE &&
            parsed <= MAX_FONT_SIZE
        )
        {
            const newSize = Math.round(parsed);
            applyStyle({ ...currentStyle!, fontSize: newSize });
        }
    }

    function handleFontSizeBlur(): void
    {
        const parsed = Number(fontSizeInput);
        const newSize =
            fontSizeInput.trim() === '' || !Number.isFinite(parsed)
                ? fontSize
                : Math.round(clamp(parsed, MIN_FONT_SIZE, MAX_FONT_SIZE));

        setFontSizeInput(String(newSize));

        if (newSize !== fontSize)
        {
            applyStyle({ ...currentStyle!, fontSize: newSize });
        }
    }

    function handleColorChange(newColor: string): void
    {
        applyStyle({ ...currentStyle!, color: newColor });
    }

    const availableFonts = FONT_OPTIONS.includes(fontFamily)
        ? FONT_OPTIONS
        : [fontFamily, ...FONT_OPTIONS];

    const colorInputValue = toColorInputValue(color) || '#000000';

    return (
        <div className={styles.panel}>
            <select
                className={styles.select}
                value={fontFamily}
                onChange={event =>
                    handleFontFamilyChange(event.currentTarget.value)
                }
            >
                {availableFonts.map(font => (
                    <option key={font} value={font}>
                        {font}
                    </option>
                ))}
            </select>

            <div className={styles.sizeRow}>
                <Button
                    text="-"
                    className={styles.stepButton}
                    disabled={fontSize <= MIN_FONT_SIZE}
                    onClick={() => handleFontSizeStep(-1)}
                />
                <input
                    type="number"
                    min={MIN_FONT_SIZE}
                    max={MAX_FONT_SIZE}
                    className={styles.sizeInput}
                    value={fontSizeInput}
                    onChange={event =>
                        handleFontSizeInputChange(event.currentTarget.value)
                    }
                    onBlur={handleFontSizeBlur}
                />
                <Button
                    text="+"
                    className={styles.stepButton}
                    disabled={fontSize >= MAX_FONT_SIZE}
                    onClick={() => handleFontSizeStep(1)}
                />
            </div>

            <TextInput
                type="color"
                value={colorInputValue}
                onChange={handleColorChange}
            />
        </div>
    );
}

export { TextStylePanel };
