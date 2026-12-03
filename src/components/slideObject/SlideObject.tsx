import type { CSSProperties, MouseEvent } from 'react';
import type { SlideObject as SlideObjectModel, Point } from '../../types/objects.js';
import type { ResizeHandle, ResizeDelta } from '../../hooks/useResizeObject.js';
import { SLIDE_WIDTH, SLIDE_HEIGHT, MIN_OBJECT_SIZE } from '../../constants.js';
import styles from './SlideObject.module.css';
import { DraftTextStyle } from '../textStylePanel/TextStylePanel.js';

type SlideObjectProps = {
    object: SlideObjectModel;
    isSelected?: boolean;
    draftTextStyle?: DraftTextStyle;
    dragDelta?: Point | null;
    resizeDelta?: ResizeDelta | null;
    onMouseDown?: (event: MouseEvent) => void;
    onResizeMouseDown?: (handle: ResizeHandle, event: MouseEvent) => void;
}

const RESIZE_HANDLES: { id: ResizeHandle; className: string }[] = [
    { id: 'nw', className: styles.handleNw },
    { id: 'ne', className: styles.handleNe },
    { id: 'sw', className: styles.handleSw },
    { id: 'se', className: styles.handleSe }
];

function getBoxStyle(
    object: SlideObjectModel,
    dragDelta?: Point | null,
    resizeDelta?: ResizeDelta | null
): CSSProperties
{
    const x = object.position.x + (dragDelta?.x ?? 0) + (resizeDelta?.x ?? 0);
    const y = object.position.y + (dragDelta?.y ?? 0) + (resizeDelta?.y ?? 0);
    const width = Math.max(MIN_OBJECT_SIZE, object.size.width + (resizeDelta?.width ?? 0));
    const height = Math.max(MIN_OBJECT_SIZE, object.size.height + (resizeDelta?.height ?? 0));

    return {
        left: `${(x / SLIDE_WIDTH) * 100}%`,
        top: `${(y / SLIDE_HEIGHT) * 100}%`,
        width: `${(width / SLIDE_WIDTH) * 100}%`,
        height: `${(height / SLIDE_HEIGHT) * 100}%`
    };
}

function SlideObject({ 
    object,
    isSelected = false,
    draftTextStyle,
    dragDelta = null,
    resizeDelta = null,
    onMouseDown,
    onResizeMouseDown
}: SlideObjectProps)
{
    return (
        <div
            className={`${styles.object} ${isSelected ? styles.selected : ''}`}
            style={getBoxStyle(object, dragDelta, resizeDelta)}
            onMouseDown={onMouseDown}
        >
            {object.type === 'text' ? (
                <div
                    className={styles.text}
                    style={ draftTextStyle && object.id === draftTextStyle?.objectId ? {
                            fontFamily: draftTextStyle.style.fontFamily,
                            fontSize: `${(draftTextStyle.style.fontSize / SLIDE_WIDTH) * 100}cqw`,
                            color: draftTextStyle.style.color
                        } : {
                            fontFamily: object.textStyle.fontFamily,
                            fontSize: `${(object.textStyle.fontSize / SLIDE_WIDTH) * 100}cqw`,
                            color: object.textStyle.color
                    }}
                >
                    {object.text}
                </div>
            ) : (
                <img
                    className={styles.media}
                    src={object.src}
                    draggable={false}
                />
            )}

            {isSelected && RESIZE_HANDLES.map(handle => (
                <div
                    key={handle.id}
                    className={`${styles.resizeHandle} ${handle.className}`}
                    onMouseDown={event => onResizeMouseDown?.(handle.id, event)}
                />
            ))}
        </div>
    );
}

export { SlideObject };