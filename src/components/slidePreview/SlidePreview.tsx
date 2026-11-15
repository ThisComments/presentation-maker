import { forwardRef } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import type { Slide, Background } from '../../types/slide.js';
import type { Point, Size } from '../../types/objects.js';
import { SLIDE_WIDTH, SLIDE_HEIGHT, DEFAULT_COLOR } from '../../constants.js';
import { SlideObject } from '../slideObject/SlideObject.js';
import styles from './SlidePreview.module.css';

type SlidePreviewProps = {
    slide: Slide;
    className?: string;
    selectedObjectIds?: string[];
    movingObjectIds?: string[];
    dragDelta?: Point | null;
    resizingObjectId?: string | null;
    resizeDelta?: Size | null;
    onObjectMouseDown?: (objectId: string, event: MouseEvent) => void;
    onResizeMouseDown?: (objectId: string, event: MouseEvent) => void;
    onSlideMouseDown?: () => void;
}

function getBackgroundStyle(
    background: Background
): CSSProperties
{
    switch (background.type)
    {
        case 'color':
            return { backgroundColor: background.color };

        case 'image':
            return {
                backgroundColor: DEFAULT_COLOR,
                backgroundImage: `url("${background.src}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
            };

        case 'gradient':
            if (background.colors.length === 0)
            {
                return { backgroundColor: DEFAULT_COLOR };
            }

            if (background.colors.length === 1)
            {
                return { backgroundColor: background.colors[0] };
            }

            return {
                backgroundColor: DEFAULT_COLOR,
                backgroundImage:
                    `linear-gradient(${background.angle}deg, ${background.colors.join(', ')})`
            };
    }
}

const SlidePreview = forwardRef<HTMLDivElement, SlidePreviewProps>(function SlidePreview(
    { 
        slide, 
        className = '',
        selectedObjectIds = [],
        movingObjectIds = [],
        dragDelta = null,
        resizingObjectId = null,
        resizeDelta = null,
        onObjectMouseDown,
        onResizeMouseDown,
        onSlideMouseDown
    },
    ref
) {
    const style: CSSProperties = {
        ...getBackgroundStyle(slide.background),
        aspectRatio: `${SLIDE_WIDTH} / ${SLIDE_HEIGHT}`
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
                        isSelected={selectedObjectIds.includes(object.id)}
                        dragDelta={isMoving ? dragDelta : null}
                        resizeDelta={isResizing ? resizeDelta : null}
                        onMouseDown={event => onObjectMouseDown?.(object.id, event)}
                        onResizeMouseDown={event => onResizeMouseDown?.(object.id, event)}
                    />
                );
            })}
        </div>
    );
});

export { SlidePreview };