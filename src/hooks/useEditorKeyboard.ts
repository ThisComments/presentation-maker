import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import {
    selectIsPreviewMode,
    selectPreviewSlideIndex,
    selectPendingDeleteSlideId,
} from '../store/selectors.js';
import {
    undo,
    redo,
    setPreviewMode,
    setPreviewSlideIndex,
    cancelSlideDeletion,
} from '../store/slices/presentationSlice.js';

function useEditorKeyboard(): void
{
    const dispatch = useAppDispatch();
    const isPreviewMode = useAppSelector(selectIsPreviewMode);
    const previewSlideIndex = useAppSelector(selectPreviewSlideIndex);
    const pendingDeleteSlideId = useAppSelector(selectPendingDeleteSlideId);

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent): void
        {
            if (event.key === 'Escape')
            {
                if (isPreviewMode)
                {
                    dispatch(setPreviewMode(false));
                }
                else if (pendingDeleteSlideId)
                {
                    dispatch(cancelSlideDeletion());
                }

                return;
            }

            if (isPreviewMode)
            {
                if (event.key === 'ArrowRight' || event.key === 'PageDown')
                {
                    event.preventDefault();
                    dispatch(setPreviewSlideIndex(previewSlideIndex + 1));
                }
                else if (event.key === 'ArrowLeft' || event.key === 'PageUp')
                {
                    event.preventDefault();
                    dispatch(setPreviewSlideIndex(previewSlideIndex - 1));
                }

                return;
            }

            const target = event.target as HTMLElement | null;
            const isInput = target && (
                target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.isContentEditable
            );

            if (isInput || !event.ctrlKey)
            {
                return;
            }

            const isUndoKey = !event.shiftKey && event.code === 'KeyZ';
            const isRedoKey =
                (!event.shiftKey && event.code === 'KeyY') ||
                (event.shiftKey && event.code === 'KeyZ');

            if (isUndoKey)
            {
                event.preventDefault();
                dispatch(undo());
            }
            else if (isRedoKey)
            {
                event.preventDefault();
                dispatch(redo());
            }
        }

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [dispatch, isPreviewMode, previewSlideIndex, pendingDeleteSlideId]);
}

export { useEditorKeyboard };
