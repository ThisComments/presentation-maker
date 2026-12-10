import type { CSSProperties, MouseEvent } from 'react';
import type { SlideObject as SlideObjectModel, Point } from '../../types/objects.js';
import type { ResizeHandle, ResizeDelta } from '../../hooks/useResizeObject.js';
import { SLIDE_WIDTH, SLIDE_HEIGHT, MIN_OBJECT_SIZE } from '../../constants.js';
import { useAppSelector } from '../../store/hooks.js';
import {
    selectIsObjectSelected,
    selectObjectDraftTextStyle,
} from '../../store/selectors.js';
import styles from './SlideObject.module.css';

type SlideObjectProps = {
    object: SlideObjectModel;
    interactive?: boolean;
    dragDelta?: Point | null;
    resizeDelta?: ResizeDelta | null;
    onMouseDown?: (event: MouseEvent) => void;
    onResizeMouseDown?: (handle: ResizeHandle, event: MouseEvent) => void;
}

const RESIZE_HANDLES: { id: ResizeHandle; className: string }[] = [
    { id: 'nw', className: styles.handleNw },
    { id: 'ne', className: styles.handleNe },
    { id: 'sw', className: styles.handleSw },
    { id: 'se', className: styles.handleSe },
];

function getBoxStyle(
    object: SlideObjectModel,
    dragDelta?: Point | null,
    resizeDelta?: ResizeDelta | null
): CSSProperties
{
    const x = object.position.x + (dragDelta?.x ?? 0) + (resizeDelta?.x ?? 0);
    const y = object.position.y + (dragDelta?.y ?? 0) + (resizeDelta?.y ?? 0);
    const width = Math.max(
        MIN_OBJECT_SIZE,
        object.size.width + (resizeDelta?.width ?? 0)
    );
    const height = Math.max(
        MIN_OBJECT_SIZE,
        object.size.height + (resizeDelta?.height ?? 0)
    );

    return {
        left: `${(x / SLIDE_WIDTH) * 100}%`,
        top: `${(y / SLIDE_HEIGHT) * 100}%`,
        width: `${(width / SLIDE_WIDTH) * 100}%`,
        height: `${(height / SLIDE_HEIGHT) * 100}%`,
    };
}

function SlideObject({
    object,
    interactive = false,
    dragDelta = null,
    resizeDelta = null,
    onMouseDown,
    onResizeMouseDown,
}: SlideObjectProps)
{
    const isSelected = useAppSelector(
        state => interactive && selectIsObjectSelected(state, object.id)
    );
    const draftStyle = useAppSelector(state =>
        interactive ? selectObjectDraftTextStyle(state, object.id) : null
    );

    const textStyle =
        object.type === 'text' ? (draftStyle ?? object.textStyle) : null;

    return (
        <div
            className={`${styles.object} ${isSelected ? styles.selected : ''}`}
            style={getBoxStyle(object, dragDelta, resizeDelta)}
            onMouseDown={onMouseDown}
        >
            {object.type === 'text' && textStyle ? (
                <div
                    className={styles.text}
                    style={{
                        fontFamily: textStyle.fontFamily,
                        fontSize: `${(textStyle.fontSize / SLIDE_WIDTH) * 100}cqw`,
                        color: textStyle.color,
                    }}
                >
                    {object.text}
                </div>
            ) : (
                <img
                    className={styles.media}
                    src={object.type === 'media' ? object.src : ''}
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
