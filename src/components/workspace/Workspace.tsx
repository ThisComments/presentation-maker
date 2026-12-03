import { useEffect, useRef } from 'react';
import type { Slide } from '../../types/slide.js';
import { dispatch } from '../../editor.js';
import { modifySlide } from '../../functions/presentation.js';
import { removeObject } from '../../functions/objects.js';
import { useDragObjects } from '../../hooks/useDragObjects.js';
import { useResizeObject } from '../../hooks/useResizeObject.js';
import { SlidePreview } from '../slidePreview/SlidePreview.js';
import styles from './Workspace.module.css';
import { DraftTextStyle } from '../textStylePanel/TextStylePanel.js';

type WorkspaceProps = {
    slide: Slide | undefined;
    draftTextStyle: DraftTextStyle;
    selectedObjectIds: string[];
    setSelectedObjectIds: React.Dispatch<React.SetStateAction<string[]>>;
}

function Workspace({ 
    slide,
    draftTextStyle,
    selectedObjectIds,
    setSelectedObjectIds
}: WorkspaceProps)
{
    const slideRef = useRef<HTMLDivElement>(null);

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
    }, [slide, selectedObjectIds, setSelectedObjectIds]);

    function handleClearSelection(): void
    {
        setSelectedObjectIds([]);
    }

    if (!slide)
    {
        return (
            <div className={styles.workspace}>
                <p className={styles.empty}>
                    Нет слайдов. Нажмите "+", чтобы добавить первый слайд.
                </p>
            </div>
        );
    }

    return (
        <div className={styles.workspace}>
            <div
                className={styles.canvas}
                onMouseDown={handleClearSelection}
            >
                <SlidePreview
                    ref={slideRef}
                    slide={slide}
                    className={styles.slide}
                    selectedObjectIds={selectedObjectIds}
                    movingObjectIds={movingObjectIds}
                    draftTextStyle={draftTextStyle}
                    dragDelta={dragDelta}
                    resizingObjectId={resizingObjectId}
                    resizeDelta={resizeDelta}
                    onObjectMouseDown={handleObjectMouseDown}
                    onResizeMouseDown={handleResizeMouseDown}
                    onSlideMouseDown={handleClearSelection}
                />
            </div>
        </div>
    );
}

export { Workspace };