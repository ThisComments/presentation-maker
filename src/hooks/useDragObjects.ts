import { useState, useRef, useEffect } from 'react';
import type { RefObject, MouseEvent as ReactMouseEvent } from 'react';
import type { Point } from '../types/objects.js';
import { SLIDE_WIDTH } from '../constants.js';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { selectActiveSlide, selectSelectedObjectIds } from '../store/selectors.js';
import {
    moveObjects,
    setSelectedObjectIds,
    toggleObjectSelection,
} from '../store/slices/presentationSlice.js';

type DragState = {
    clickedObjectId: string;
    isShift: boolean;
    movingObjectIds: string[];
    startClient: Point;
    initialPositions: Record<string, Point>;
    hasMoved: boolean;
}

type UseDragObjectsParams = {
    slideRef: RefObject<HTMLDivElement | null>;
}

function useDragObjects({ slideRef }: UseDragObjectsParams)
{
    const dispatch = useAppDispatch();
    const slide = useAppSelector(selectActiveSlide);
    const selectedObjectIds = useAppSelector(selectSelectedObjectIds);

    const [movingObjectIds, setMovingObjectIds] = useState<string[]>([]);
    const [dragDelta, setDragDelta] = useState<Point | null>(null);

    const dragStateRef = useRef<DragState | null>(null);

    function handleObjectMouseDown(objectId: string, event: ReactMouseEvent): void
    {
        if (event.button !== 0 || !slide)
        {
            return;
        }

        event.stopPropagation();

        const isShift = event.shiftKey;
        let movingIds: string[] = [];

        if (isShift)
        {
            const isSelected = selectedObjectIds.includes(objectId);
            dispatch(toggleObjectSelection(objectId));

            if (isSelected)
            {
                return;
            }

            movingIds = [...selectedObjectIds, objectId];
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
                dispatch(setSelectedObjectIds([objectId]));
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
            hasMoved: false,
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

            if (
                !dragStateRef.current.hasMoved &&
                (Math.abs(dx) > 3 || Math.abs(dy) > 3)
            )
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
                y: dy / scale,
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
                startClient,
            } = dragStateRef.current;

            dragStateRef.current = null;
            setMovingObjectIds([]);
            setDragDelta(null);

            if (!hasMoved)
            {
                if (!isShift && ids.length > 1)
                {
                    dispatch(setSelectedObjectIds([clickedObjectId]));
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

            const positions: Record<string, Point> = {};

            for (const id of ids)
            {
                const initialPos = initialPositions[id];
                if (initialPos)
                {
                    positions[id] = {
                        x: Math.round(initialPos.x + deltaSlideX),
                        y: Math.round(initialPos.y + deltaSlideY),
                    };
                }
            }

            dispatch(moveObjects({ slideId: slide.id, positions }));
        }

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [slide, slideRef, dispatch]);

    return {
        movingObjectIds,
        dragDelta,
        handleObjectMouseDown,
    };
}

export { useDragObjects };
