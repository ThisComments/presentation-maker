import { useState, useRef, useEffect } from 'react';
import type { RefObject, MouseEvent as ReactMouseEvent } from 'react';
import type { Slide } from '../types/slide.js';
import type { Point, Size } from '../types/objects.js';
import { SLIDE_WIDTH, MIN_OBJECT_SIZE } from '../constants.js';
import { dispatch } from '../editor.js';
import { modifySlide } from '../functions/presentation.js';
import { resizeObject } from '../functions/objects.js';

type ResizeState = {
    objectId: string;
    startClient: Point;
    initialSize: Size;
    hasResized: boolean;
}

type UseResizeObjectParams = {
    slide: Slide | undefined;
    slideRef: RefObject<HTMLDivElement | null>;
}

function useResizeObject({
    slide,
    slideRef
}: UseResizeObjectParams)
{
    const [resizingObjectId, setResizingObjectId] = useState<string | null>(null);
    const [resizeDelta, setResizeDelta] = useState<Size | null>(null);

    const resizeStateRef = useRef<ResizeState | null>(null);

    function handleResizeMouseDown(objectId: string, event: ReactMouseEvent): void
    {
        if (event.button !== 0 || !slide)
        {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        const obj = slide.objects.find(item => item.id === objectId);
        if (!obj)
        {
            return;
        }

        resizeStateRef.current = {
            objectId,
            startClient: { x: event.clientX, y: event.clientY },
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

            const { startClient } = resizeStateRef.current;
            const dx = event.clientX - startClient.x;
            const dy = event.clientY - startClient.y;

            const rect = slideRef.current.getBoundingClientRect();
            const scale = rect.width / SLIDE_WIDTH;

            if (scale <= 0)
            {
                return;
            }

            resizeStateRef.current.hasResized = true;

            setResizeDelta({
                width: dx / scale,
                height: dy / scale
            });
        }

        function handleMouseUp(event: MouseEvent): void
        {
            if (!resizeStateRef.current)
            {
                return;
            }

            const { objectId, startClient, initialSize, hasResized } = resizeStateRef.current;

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

            const deltaWidth = (event.clientX - startClient.x) / scale;
            const deltaHeight = (event.clientY - startClient.y) / scale;

            const newSize: Size = {
                width: Math.max(MIN_OBJECT_SIZE, Math.round(initialSize.width + deltaWidth)),
                height: Math.max(MIN_OBJECT_SIZE, Math.round(initialSize.height + deltaHeight))
            };

            dispatch(modifySlide, {
                slideId: slide.id,
                modifier: (currentSlide: Slide) =>
                    resizeObject(currentSlide, objectId, newSize)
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

export { useResizeObject };