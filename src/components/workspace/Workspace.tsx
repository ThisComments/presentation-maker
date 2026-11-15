import { useState, useEffect, useRef } from 'react';
import type { Presentation } from '../../types/presentation.js';
import type { Slide } from '../../types/slide.js';
import { getActiveSlideId, dispatch } from '../../editor.js';
import { modifySlide } from '../../functions/presentation.js';
import { removeObject } from '../../functions/objects.js';
import { useDragObjects } from '../../hooks/useDragObjects.js';
import { useResizeObject } from '../../hooks/useResizeObject.js';
import { SlidePreview } from '../slidePreview/SlidePreview.js';
import { SlideProperties } from '../slideProperties/SlideProperties.js';
import styles from './Workspace.module.css';

type WorkspaceProps = {
    presentation: Presentation;
}

function Workspace({ 
    presentation 
}: WorkspaceProps)
{
    const activeSlideId = getActiveSlideId();

    const slide = presentation.slides.find(s => s.id === activeSlideId)
        || presentation.slides[0];

    const slideRef = useRef<HTMLDivElement>(null);
    const [selectedObjectIds, setSelectedObjectIds] = useState<string[]>([]);

    const {
        movingObjectIds,
        dragDelta,
        handleObjectMouseDown
    } = useDragObjects({
        slide,
        slideRef,
        selectedObjectIds,
        setSelectedObjectIds
    });

    const {
        resizingObjectId,
        resizeDelta,
        handleResizeMouseDown
    } = useResizeObject({
        slide,
        slideRef
    });

    useEffect(() => {
        setSelectedObjectIds([]);
    }, [slide?.id]);

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent): void
        {
            const target = event.target as HTMLElement | null;
            const isInput = target && (
                target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.isContentEditable
            );

            if (isInput)
            {
                return;
            }

            if (event.key === 'Delete' || event.key === 'Backspace')
            {
                if (selectedObjectIds.length === 0 || !slide)
                {
                    return;
                }

                event.preventDefault();

                dispatch(modifySlide, {
                    slideId: slide.id,
                    modifier: (currentSlide: Slide) =>
                        selectedObjectIds.reduce(
                            (acc, id) => removeObject(acc, id),
                            currentSlide
                        )
                });

                setSelectedObjectIds([]);
            }
        }

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [slide, selectedObjectIds]);

    function handleClearSelection(): void
    {
        setSelectedObjectIds([]);
    }

    if (!slide)
    {
        return (
            <div className={styles.workspace}>
                <p className={styles.empty}>
                    Нет слайдов. Нажмите "Добавить слайд", чтобы начать.
                </p>
            </div>
        );
    }

    return (
        <div className={styles.workspace}>
            <div className={styles.canvas} onMouseDown={handleClearSelection}>
                <SlidePreview
                    ref={slideRef}
                    slide={slide}
                    className={styles.slide}
                    selectedObjectIds={selectedObjectIds}
                    movingObjectIds={movingObjectIds}
                    dragDelta={dragDelta}
                    resizingObjectId={resizingObjectId}
                    resizeDelta={resizeDelta}
                    onObjectMouseDown={handleObjectMouseDown}
                    onResizeMouseDown={handleResizeMouseDown}
                    onSlideMouseDown={handleClearSelection}
                />
            </div>
            <SlideProperties slide={slide} />
        </div>
    );
}

export { Workspace };