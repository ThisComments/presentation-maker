import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import { selectActiveSlide, selectSelectedObjectIds } from '../../store/selectors.js';
import {
    clearSelection,
    removeObjects,
} from '../../store/slices/presentationSlice.js';
import { useDragObjects } from '../../hooks/useDragObjects.js';
import { useResizeObject } from '../../hooks/useResizeObject.js';
import { SlidePreview } from '../slidePreview/SlidePreview.js';
import styles from './Workspace.module.css';

function Workspace()
{
    const dispatch = useAppDispatch();
    const slide = useAppSelector(selectActiveSlide);
    const selectedObjectIds = useAppSelector(selectSelectedObjectIds);

    const slideRef = useRef<HTMLDivElement>(null);

    const {
        movingObjectIds,
        dragDelta,
        handleObjectMouseDown,
    } = useDragObjects({ slideRef });

    const {
        resizingObjectId,
        resizeDelta,
        handleResizeMouseDown,
    } = useResizeObject({ slideRef });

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
                dispatch(
                    removeObjects({
                        slideId: slide.id,
                        objectIds: selectedObjectIds,
                    })
                );
            }
        }

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [slide, selectedObjectIds, dispatch]);

    function handleClearSelection(): void
    {
        dispatch(clearSelection());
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
                    interactive
                    className={styles.slide}
                    movingObjectIds={movingObjectIds}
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
