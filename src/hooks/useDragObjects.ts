import { useState, useRef, useEffect } from 'react';
import type { RefObject, MouseEvent as ReactMouseEvent } from 'react';
import type { Slide } from '../types/slide.js';
import type { Point } from '../types/objects.js';
import { SLIDE_WIDTH } from '../constants.js';
import { dispatch } from '../editor.js';
import { modifySlide } from '../functions/presentation.js';
import { moveObject } from '../functions/objects.js';

type DragState = {
    clickedObjectId: string;
    isShift: boolean;
    movingObjectIds: string[];
    startClient: Point;
    initialPositions: Record<string, Point>;
    hasMoved: boolean;
}

type UseDragObjectsParams = {
    slide: Slide | undefined;
    slideRef: RefObject<HTMLDivElement | null>;
    selectedObjectIds: string[];
    setSelectedObjectIds: React.Dispatch<React.SetStateAction<string[]>>;
}

function useDragObjects({
    slide,
    slideRef,
    selectedObjectIds,
    setSelectedObjectIds
}: UseDragObjectsParams)
{
    const [movingObjectIds, setMovingObjectIds] = useState<string[]>([]);
    const [dragDelta, setDragDelta] = useState<Point | null>(null);

    const dragStateRef = useRef<DragState | null>(null);

    function handleObjectMouseDown(objectId: string, event: ReactMouseEvent): void
    {
        if (event.button !== 0 || !slide)
        {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        const isShift = event.shiftKey;
        let movingIds: string[] = [];

        if (isShift)
        {
            const isSelected = selectedObjectIds.includes(objectId);
            const newSelected = isSelected
                ? selectedObjectIds.filter(id => id !== objectId)
                : [...selectedObjectIds, objectId];

            setSelectedObjectIds(newSelected);

            if (isSelected)
            {
                return;
            }

            movingIds = newSelected;
        }
        else
        {
            if (selectedObjectIds.includes(objectId))
            {
                movingIds = selectedObjectIds;
            }
            else
            {
                movingIds = [objectId];
                setSelectedObjectIds([objectId]);
            }
        }

        const initialPositions: Record<string, Point> = {};

        for (const id of movingIds)
        {
            const obj = slide.objects.find(obj => obj.id === id);
            if (obj)
            {
                initialPositions[id] = { ...obj.position };
            }
        }

        dragStateRef.current = {
            clickedObjectId: objectId,
            isShift,
            movingObjectIds: movingIds,
            startClient: { x: event.clientX, y: event.clientY },
            initialPositions,
            hasMoved: false
        };
    }

    useEffect(() => {
        function handleMouseMove(event: MouseEvent): void
        {
            if (!dragStateRef.current || !slideRef.current)
            {
                return;
            }

            const { startClient, movingObjectIds: ids } = dragStateRef.current;
            const dx = event.clientX - startClient.x;
            const dy = event.clientY - startClient.y;

            if (!dragStateRef.current.hasMoved && (Math.abs(dx) > 3 || Math.abs(dy) > 3))
            {
                dragStateRef.current.hasMoved = true;
                setMovingObjectIds(ids);
            }

            if (!dragStateRef.current.hasMoved)
            {
                return;
            }

            const rect = slideRef.current.getBoundingClientRect();
            const scale = rect.width / SLIDE_WIDTH;

            if (scale <= 0)
            {
                return;
            }

            setDragDelta({
                x: dx / scale,
                y: dy / scale
            });
        }

        function handleMouseUp(event: MouseEvent): void
        {
            if (!dragStateRef.current)
            {
                return;
            }

            const {
                clickedObjectId,
                isShift,
                movingObjectIds: ids,
                initialPositions,
                hasMoved,
                startClient
            } = dragStateRef.current;

            dragStateRef.current = null;
            setMovingObjectIds([]);
            setDragDelta(null);

            if (!hasMoved)
            {
                if (!isShift && ids.length > 1)
                {
                    setSelectedObjectIds([clickedObjectId]);
                }
                return;
            }

            if (!slideRef.current || !slide)
            {
                return;
            }

            const rect = slideRef.current.getBoundingClientRect();
            const scale = rect.width / SLIDE_WIDTH;

            if (scale <= 0)
            {
                return;
            }

            const deltaSlideX = (event.clientX - startClient.x) / scale;
            const deltaSlideY = (event.clientY - startClient.y) / scale;

            dispatch(modifySlide, {
                slideId: slide.id,
                modifier: (currentSlide: Slide) =>
                {
                    let updated = currentSlide;

                    for (const id of ids)
                    {
                        const initialPos = initialPositions[id];
                        if (initialPos)
                        {
                            const newPos: Point = {
                                x: Math.round(initialPos.x + deltaSlideX),
                                y: Math.round(initialPos.y + deltaSlideY)
                            };
                            updated = moveObject(updated, id, newPos);
                        }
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
    }, [slide, slideRef, setSelectedObjectIds]);

    return {
        movingObjectIds,
        dragDelta,
        handleObjectMouseDown
    };
}

export { useDragObjects };