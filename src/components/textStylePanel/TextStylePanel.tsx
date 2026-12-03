import { useState, useEffect } from 'react';
import type { Slide } from '../../types/slide.js';
import type { TextObject, TextStyle } from '../../types/objects.js';
import { dispatch } from '../../editor.js';
import { modifySlide } from '../../functions/presentation.js';
import { updateTextObjectStyle } from '../../functions/objects.js';
import { toColorInputValue } from '../../utils/color.js';
import { FONT_OPTIONS, MAX_FONT_SIZE, MIN_FONT_SIZE } from '../../constants.js';
import { clamp } from '../../utils/clamp.js';
import { Button } from '../ui/button/Button.js';
import { TextInput } from '../ui/textInput/TextInput.js';
import styles from './TextStylePanel.module.css';

type TextStylePanelProps = {
    slideId: string;
    object: TextObject;
    draftTextStyle: DraftTextStyle;
    setDraftStyle: (draftTextStyle: DraftTextStyle) => void
}

type DraftTextStyle = { 
    slideId: string; 
    objectId: string; 
    style: TextStyle 
} | null;

function TextStylePanel({
    slideId,
    object,
    draftTextStyle,
    setDraftStyle
}: TextStylePanelProps)
{
    const [fontSizeInput, setFontSizeInput] = useState(String(object.textStyle.fontSize));

    useEffect(() => {
        setFontSizeInput(String(object.textStyle.fontSize));
    }, [object.id, object.textStyle.fontSize]);

    const { fontFamily, fontSize, color } = draftTextStyle ? draftTextStyle.style : object.textStyle;

    function applyStyle(newStyle: TextStyle): void
    {
        setDraftStyle({
            slideId,
            objectId: object.id, 
            style: newStyle
        });
    }

    function handleFontFamilyChange(newFontFamily: string): void
    {
        applyStyle(draftTextStyle
            ? { ...draftTextStyle.style, fontFamily: newFontFamily }
            : { ...object.textStyle, fontFamily: newFontFamily }
        );
    }

    function handleFontSizeStep(delta: number): void
    {
        const newSize = Math.round(clamp(fontSize + delta, MIN_FONT_SIZE, MAX_FONT_SIZE));

        setFontSizeInput(String(newSize));
        applyStyle(draftTextStyle
            ? { ...draftTextStyle.style, fontSize: newSize }
            : { ...object.textStyle, fontSize: newSize }
        );
    }

    function handleFontSizeInputChange(value: string): void
    {
        setFontSizeInput(value);

        const parsed = Number(value);
        if (value.trim() !== '' && Number.isFinite(parsed) && parsed >= MIN_FONT_SIZE && parsed <= MAX_FONT_SIZE)
        {
            const newSize = Math.round(parsed);
            applyStyle(draftTextStyle
                ? { ...draftTextStyle.style, fontSize: newSize }
                : { ...object.textStyle, fontSize: newSize }
            );
        }
    }

    function handleFontSizeBlur(): void
    {
        const parsed = Number(fontSizeInput);
        const newSize = fontSizeInput.trim() === '' || !Number.isFinite(parsed)
            ? fontSize
            : Math.round(clamp(parsed, MIN_FONT_SIZE, MAX_FONT_SIZE));

        setFontSizeInput(String(newSize));

        if (newSize !== fontSize)
        {
            applyStyle(draftTextStyle
                ? { ...draftTextStyle.style, fontSize: newSize }
                : { ...object.textStyle, fontSize: newSize }
            );
        }
    }

    function handleColorChange(newColor: string): void
    {
        applyStyle(draftTextStyle
            ? { ...draftTextStyle.style, color: newColor }
            : { ...object.textStyle, color: newColor }
        );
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
                onChange={event => handleFontFamilyChange(event.currentTarget.value)}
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
                    onChange={event => handleFontSizeInputChange(event.currentTarget.value)}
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

export type { DraftTextStyle };