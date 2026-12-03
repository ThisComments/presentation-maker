import { useState, useRef, useEffect } from 'react';
import type { RefObject, MouseEvent as ReactMouseEvent } from 'react';
import type { Slide } from '../types/slide.js';
import type { Point, Size } from '../types/objects.js';
import { SLIDE_WIDTH, SLIDE_HEIGHT, MIN_OBJECT_SIZE } from '../constants.js';
import { dispatch } from '../editor.js';
import { modifySlide } from '../functions/presentation.js';
import { resizeObject, moveObject } from '../functions/objects.js';
import { clamp } from '../utils/clamp.js'

type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se';

type ResizeDelta = {
    x: number;
    y: number;
    width: number;
    height: number;
}

type ResizeState = {
    objectId: string;
    handle: ResizeHandle;
    startClient: Point;
    initialPos: Point;
    initialSize: Size;
    hasResized: boolean;
}

type UseResizeObjectParams = {
    slide: Slide | undefined;
    slideRef: RefObject<HTMLDivElement | null>;
}

function calculateResizedBounds(
    initialPos: Point,
    initialSize: Size,
    handle: ResizeHandle,
    dx: number,
    dy: number
): { position: Point; size: Size }
{
    let x = initialPos.x;
    let y = initialPos.y;
    let width = initialSize.width;
    let height = initialSize.height;

    if (handle === 'se' || handle === 'ne')
    {
        width = Math.round(clamp(initialSize.width + dx, MIN_OBJECT_SIZE, SLIDE_WIDTH - x));
    }
    else
    {
        width = Math.round(clamp(initialSize.width - dx, MIN_OBJECT_SIZE, x + initialSize.width));
        x = Math.max(0, initialPos.x + (initialSize.width - width));
    }

    if (handle === 'se' || handle === 'sw')
    {
        height = Math.round(clamp(initialSize.height + dy, MIN_OBJECT_SIZE, SLIDE_HEIGHT - y));
    }
    else
    {
        height = Math.round(clamp(initialSize.height - dy, MIN_OBJECT_SIZE, y + initialSize.height));
        y = Math.max(0, initialPos.y + (initialSize.height - height));
    }

    return {
        position: { x, y },
        size: { width, height }
    };
}

function useResizeObject({
    slide,
    slideRef
}: UseResizeObjectParams)
{
    const [resizingObjectId, setResizingObjectId] = useState<string | null>(null);
    const [resizeDelta, setResizeDelta] = useState<ResizeDelta | null>(null);

    const resizeStateRef = useRef<ResizeState | null>(null);

    function handleResizeMouseDown(
        objectId: string,
        handle: ResizeHandle,
        event: ReactMouseEvent
    ): void
    {
        if (event.button !== 0 || !slide)
        {
            return;
        }

        event.stopPropagation();

        const obj = slide.objects.find(item => item.id === objectId);
        if (!obj)
        {
            return;
        }

        resizeStateRef.current = {
            objectId,
            handle,
            startClient: { x: event.clientX, y: event.clientY },
            initialPos: { ...obj.position },
            initialSize: { ...obj.size },
            hasResized: false
        };

        setResizingObjectId(objectId);
    }

    useEffect(() => {
        function handleMouseMove(event: MouseEvent): void
        {
            if (!resizeStateRef.current || !slideRef.current)
            {
                return;
            }

            const { handle, startClient, initialPos, initialSize } = resizeStateRef.current;

            const rect = slideRef.current.getBoundingClientRect();
            const scale = rect.width / SLIDE_WIDTH;

            if (scale <= 0)
            {
                return;
            }

            resizeStateRef.current.hasResized = true;

            const dx = (event.clientX - startClient.x) / scale;
            const dy = (event.clientY - startClient.y) / scale;

            const { position, size } = calculateResizedBounds(
                initialPos,
                initialSize,
                handle,
                dx,
                dy
            );

            setResizeDelta({
                x: position.x - initialPos.x,
                y: position.y - initialPos.y,
                width: size.width - initialSize.width,
                height: size.height - initialSize.height
            });
        }

        function handleMouseUp(event: MouseEvent): void
        {
            if (!resizeStateRef.current)
            {
                return;
            }

            const {
                objectId,
                handle,
                startClient,
                initialPos,
                initialSize,
                hasResized
            } = resizeStateRef.current;

            resizeStateRef.current = null;
            setResizingObjectId(null);
            setResizeDelta(null);

            if (!hasResized || !slideRef.current || !slide)
            {
                return;
            }

            const rect = slideRef.current.getBoundingClientRect();
            const scale = rect.width / SLIDE_WIDTH;

            if (scale <= 0)
            {
                return;
            }

            const dx = (event.clientX - startClient.x) / scale;
            const dy = (event.clientY - startClient.y) / scale;

            const { position, size } = calculateResizedBounds(
                initialPos,
                initialSize,
                handle,
                dx,
                dy
            );

            dispatch(modifySlide, {
                slideId: slide.id,
                modifier: (currentSlide: Slide) =>
                {
                    let updated = resizeObject(currentSlide, objectId, size);

                    if (position.x !== initialPos.x || position.y !== initialPos.y)
                    {
                        updated = moveObject(updated, objectId, position);
                    }

                    return updated;
                }
            });
        }

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [slide, slideRef]);

    return {
        resizingObjectId,
        resizeDelta,
        handleResizeMouseDown
    };
}

export type { ResizeHandle, ResizeDelta };
export { useResizeObject };