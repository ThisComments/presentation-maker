import type { CSSProperties, MouseEvent } from 'react';
import type { SlideObject as SlideObjectModel, Point, Size } from '../../types/objects.js';
import { SLIDE_WIDTH, SLIDE_HEIGHT, MIN_OBJECT_SIZE } from '../../constants.js';
import styles from './SlideObject.module.css';

type SlideObjectProps = {
    object: SlideObjectModel;
    isSelected?: boolean;
    dragDelta?: Point | null;
    resizeDelta?: Size | null;
    onMouseDown?: (event: MouseEvent) => void;
    onResizeMouseDown?: (event: MouseEvent) => void;
}

function getBoxStyle(
    object: SlideObjectModel,
    dragDelta?: Point | null,
    resizeDelta?: Size | null
): CSSProperties
{
    const x = object.position.x + (dragDelta?.x ?? 0);
    const y = object.position.y + (dragDelta?.y ?? 0);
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
                    style={{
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

            {isSelected && (
                <div
                    className={styles.resizeHandle}
                    onMouseDown={onResizeMouseDown}
                />
            )}
        </div>
    );
}

export { SlideObject };