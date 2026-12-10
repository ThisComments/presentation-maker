import { forwardRef } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import type { Slide } from '../../types/slide.js';
import type { Point } from '../../types/objects.js';
import type { ResizeHandle, ResizeDelta } from '../../hooks/useResizeObject.js';
import { SLIDE_WIDTH, SLIDE_HEIGHT } from '../../constants.js';
import { getBackgroundStyle } from '../../utils/background.js';
import { SlideObject } from '../slideObject/SlideObject.js';
import styles from './SlidePreview.module.css';

type SlidePreviewProps = {
    slide: Slide;
    className?: string;
    interactive?: boolean;
    movingObjectIds?: string[];
    dragDelta?: Point | null;
    resizingObjectId?: string | null;
    resizeDelta?: ResizeDelta | null;
    onObjectMouseDown?: (objectId: string, event: MouseEvent) => void;
    onResizeMouseDown?: (
        objectId: string,
        handle: ResizeHandle,
        event: MouseEvent
    ) => void;
    onSlideMouseDown?: () => void;
}

const SlidePreview = forwardRef<HTMLDivElement, SlidePreviewProps>(
    function SlidePreview(
        {
            slide,
            className = '',
            interactive = false,
            movingObjectIds = [],
            dragDelta = null,
            resizingObjectId = null,
            resizeDelta = null,
            onObjectMouseDown,
            onResizeMouseDown,
            onSlideMouseDown,
        },
        ref
    ) {
        const style: CSSProperties = {
            ...getBackgroundStyle(slide.background),
            aspectRatio: `${SLIDE_WIDTH} / ${SLIDE_HEIGHT}`,
        };

        return (
            <div
                ref={ref}
                className={`${styles.slide} ${className}`}
                style={style}
                onMouseDown={onSlideMouseDown}
            >
                {slide.objects.map(object => {
                    const isMoving = movingObjectIds.includes(object.id);
                    const isResizing = resizingObjectId === object.id;

                    return (
                        <SlideObject
                            key={object.id}
                            object={object}
                            interactive={interactive}
                            dragDelta={isMoving ? dragDelta : null}
                            resizeDelta={isResizing ? resizeDelta : null}
                            onMouseDown={event =>
                                onObjectMouseDown?.(object.id, event)
                            }
                            onResizeMouseDown={(handle, event) =>
                                onResizeMouseDown?.(object.id, handle, event)
                            }
                        />
                    );
                })}
            </div>
        );
    }
);

export { SlidePreview };
