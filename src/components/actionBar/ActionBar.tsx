import { useState, useEffect, useCallback } from 'react';
import type { Background } from '../../types/slide.js';
import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import {
    selectActiveSlide,
    selectCanRedo,
    selectCanUndo,
    selectHasSelectedObjects,
    selectSelectedTextObject,
} from '../../store/selectors.js';
import {
    addImageObject,
    addSlide,
    addTextObject,
    changeAllSlidesBackground,
    changeSlideBackground,
    redo,
    undo,
} from '../../store/slices/presentationSlice.js';
import {
    createTextObjectParams,
    createImageObjectParams,
} from '../../services/slidePropertiesService.js';
import { BackgroundModal } from '../backgroundModal/BackgroundModal.js';
import { TextStylePanel } from '../textStylePanel/TextStylePanel.js';
import { Button } from '../ui/button/Button.js';
import { FileButton } from '../ui/fileButton/FileButton.js';
import styles from './ActionBar.module.css';

async function runImageAction(action: () => Promise<void>): Promise<void>
{
    try
    {
        await action();
    }
    catch (error)
    {
        window.alert(
            error instanceof Error
                ? error.message
                : 'Не удалось обработать изображение'
        );
    }
}

function ActionBar()
{
    const dispatch = useAppDispatch();
    const slide = useAppSelector(selectActiveSlide);
    const hasSelectedObjects = useAppSelector(selectHasSelectedObjects);
    const selectedTextObject = useAppSelector(selectSelectedTextObject);
    const canUndo = useAppSelector(selectCanUndo);
    const canRedo = useAppSelector(selectCanRedo);

    const [isBackgroundModalOpen, setIsBackgroundModalOpen] = useState(false);

    useEffect(() => {
        setIsBackgroundModalOpen(false);
    }, [slide?.id, hasSelectedObjects]);

    const handleAddImage = useCallback(
        async (file: File): Promise<void> => {
            if (!slide)
            {
                return;
            }

            await runImageAction(async () => {
                const params = await createImageObjectParams(slide, file);
                dispatch(addImageObject(params));
            });
        },
        [slide, dispatch]
    );

    function handleSaveBackground(background: Background): void
    {
        if (!slide)
        {
            return;
        }

        dispatch(changeSlideBackground({ slideId: slide.id, background }));
        setIsBackgroundModalOpen(false);
    }

    function handleApplyBackgroundToAll(background: Background): void
    {
        dispatch(changeAllSlidesBackground(background));
        setIsBackgroundModalOpen(false);
    }

    return (
        <div className={styles.actionBar}>
            <Button
                text="+"
                title="Новый слайд"
                className={styles.addSlide}
                onClick={() => dispatch(addSlide({ id: crypto.randomUUID() }))}
            />

            <div className={styles.divider} />

            <Button
                text="↩"
                title="Отменить"
                disabled={!canUndo}
                onClick={() => dispatch(undo())}
            />
            <Button
                text="↪"
                title="Восстановить"
                disabled={!canRedo}
                onClick={() => dispatch(redo())}
            />

            <div className={styles.divider} />

            <Button
                text="Текст"
                disabled={!slide}
                onClick={() =>
                    slide && dispatch(addTextObject(createTextObjectParams(slide)))
                }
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
                    <TextStylePanel />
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
