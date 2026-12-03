import { useState, useEffect, useCallback } from 'react';
import type { Slide, Background } from '../../types/slide.js';
import {
    addNewSlide,
    changeSlideBackground,
    changeAllSlidesBackground
} from '../../editor.js';
import {
    addTextObjectToSlide,
    addImageObjectToSlide
} from '../../services/slidePropertiesService.js';
import { BackgroundModal } from '../backgroundModal/BackgroundModal.js';
import { TextStylePanel } from '../textStylePanel/TextStylePanel.js';
import type { DraftTextStyle } from '../textStylePanel/TextStylePanel.js'
import { Button } from '../ui/button/Button.js';
import { FileButton } from '../ui/fileButton/FileButton.js';
import styles from './ActionBar.module.css';

type ActionBarProps = {
    slide: Slide | undefined;
    selectedObjectIds: string[];
    draftTextStyle: DraftTextStyle;
    setDraftStyle: (draftTextStyle: DraftTextStyle) => void;
    canUndo: boolean;
    canRedo: boolean;
    onUndo: () => void;
    onRedo: () => void;
}

async function runImageAction(action: () => Promise<void>): Promise<void>
{
    try
    {
        await action();
    }
    catch (error)
    {
        window.alert(error instanceof Error ? error.message : 'Не удалось обработать изображение');
    }
}

function ActionBar({
    slide,
    selectedObjectIds,
    draftTextStyle,
    setDraftStyle,
    canUndo,
    canRedo,
    onUndo,
    onRedo
}: ActionBarProps)
{
    const [isBackgroundModalOpen, setIsBackgroundModalOpen] = useState(false);

    const hasSelectedObjects = selectedObjectIds.length > 0;

    useEffect(() => {
        setIsBackgroundModalOpen(false);
    }, [slide?.id, hasSelectedObjects]);

    const selectedObjects = slide
        ? slide.objects.filter(obj => selectedObjectIds.includes(obj.id))
        : [];

    const selectedTextObject =
        selectedObjects.length === 1 && selectedObjects[0].type === 'text'
            ? selectedObjects[0]
            : null;

    const handleAddImage = useCallback(async (file: File): Promise<void> =>
    {
        if (!slide)
        {
            return;
        }

        await runImageAction(() => addImageObjectToSlide(slide, file));
    }, [slide]);

    function handleSaveBackground(background: Background): void
    {
        if (!slide)
        {
            return;
        }

        changeSlideBackground(slide.id, background);
        setIsBackgroundModalOpen(false);
    }

    function handleApplyBackgroundToAll(background: Background): void
    {
        changeAllSlidesBackground(background);
        setIsBackgroundModalOpen(false);
    }

    return (
        <div className={styles.actionBar}>
            <Button
                text="+"
                title="Новый слайд"
                className={styles.addSlide}
                onClick={() => addNewSlide(crypto.randomUUID())}
            />

            <div className={styles.divider} />

            <Button
                text="↩"
                title="Отменить"
                disabled={!canUndo}
                onClick={onUndo}
            />
            <Button
                text="↪"
                title="Восстановить"
                disabled={!canRedo}
                onClick={onRedo}
            />

            <div className={styles.divider} />

            <Button
                text="Текст"
                disabled={!slide}
                onClick={() => slide && addTextObjectToSlide(slide)}
            />
            <FileButton
                text="Изображение"
                accept="image/*"
                disabled={!slide}
                onSelect={handleAddImage}
            />

            {slide && !hasSelectedObjects && (
                <>
                    <div className={styles.divider} />
                    <Button
                        text="Фон"
                        onClick={() => setIsBackgroundModalOpen(true)}
                    />
                </>
            )}

            {slide && selectedTextObject && (
                <>
                    <div className={styles.divider} />
                    <TextStylePanel
                        slideId={slide.id}
                        object={selectedTextObject}
                        draftTextStyle={draftTextStyle}
                        setDraftStyle={setDraftStyle}
                    />
                </>
            )}

            {slide && isBackgroundModalOpen && (
                <BackgroundModal
                    initialBackground={slide.background}
                    onSave={handleSaveBackground}
                    onApplyToAll={handleApplyBackgroundToAll}
                    onClose={() => setIsBackgroundModalOpen(false)}
                />
            )}
        </div>
    );
}

export { ActionBar };