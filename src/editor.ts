import type { Presentation } from './types/presentation.js';
import type { Point, Size, TextStyle } from './types/objects.js';
import type { Background, Slide } from './types/slide.js';

import {
    addSlide,
    removeSlides,
    setSlideBackgroundColor,
    setSlideBackgroundImage,
    setGradientBackground
} from './functions/slide.js';

import {
    addTextObject,
    addMediaObject
} from './functions/objects.js';

import { modifySlide as modifyPresentationSlide } from './functions/presentation.js';

let currentPresentation: Presentation | null = null;
let past: Presentation[] = [];
let future: Presentation[] = [];

const editorChangeHandlers = new Set<() => void>();

let previewSlideIndex = 0;
let activeSlideId: string | null = null;
let previewMode = false;
let pendingDeleteSlideId: string | null = null;

type Modifier<P = any> = (
    model: Presentation,
    params: P
) => Presentation;

function addEditorChangeHandler(handler: () => void): () => void
{
    editorChangeHandlers.add(handler);

    return () => {
        editorChangeHandlers.delete(handler);
    };
}

function setInitialState(presentation: Presentation): void
{
    currentPresentation = presentation;
    past = [];
    future = [];

    activeSlideId = presentation.slides[0]?.id ?? null;
    pendingDeleteSlideId = null;
    previewSlideIndex = 0;
    previewMode = false;
}

function notifyChange(): void
{
    for (const handler of editorChangeHandlers)
    {
        handler();
    }
}

function getSlideCount(): number
{
    return currentPresentation?.slides.length ?? 0;
}

function clampPreviewIndex(index: number): number
{
    const slideCount = getSlideCount();

    if (slideCount === 0)
    {
        return 0;
    }

    const wholeIndex = Math.trunc(index) || 0;

    return Math.min(Math.max(wholeIndex, 0), slideCount - 1);
}

function reconcileState(): void
{
    const slides = currentPresentation?.slides ?? [];

    if (!slides.some(slide => slide.id === activeSlideId))
    {
        activeSlideId = slides[0]?.id ?? null;
    }

    if (!slides.some(slide => slide.id === pendingDeleteSlideId))
    {
        pendingDeleteSlideId = null;
    }

    previewSlideIndex = clampPreviewIndex(previewSlideIndex);

    if (slides.length === 0)
    {
        previewMode = false;
    }
}

function getState(): Presentation | null
{
    return currentPresentation;
}

function dispatch(modifier: Modifier, params: any = null): void
{
    if (!currentPresentation)
    {
        console.error(
            'State is not initialized! Call setInitialState first.'
        );

        return;
    }

    const nextPresentation = modifier(
        currentPresentation,
        params
    );

    if (nextPresentation === currentPresentation)
    {
        return;
    }

    past = [...past, currentPresentation];
    future = [];
    currentPresentation = nextPresentation;

    reconcileState();
    notifyChange();
}

function undo(): void
{
    if (past.length === 0 || !currentPresentation)
    {
        return;
    }

    future = [currentPresentation, ...future];
    const previous = past[past.length - 1];
    past = past.slice(0, -1);
    currentPresentation = previous;

    reconcileState();
    notifyChange();
}

function redo(): void
{
    if (future.length === 0 || !currentPresentation)
    {
        return;
    }

    past = [...past, currentPresentation];
    const next = future[0];
    future = future.slice(1);
    currentPresentation = next;

    reconcileState();
    notifyChange();
}

function getCanUndo(): boolean
{
    return past.length > 0;
}

function getCanRedo(): boolean
{
    return future.length > 0;
}

function getHistoryState(): { canUndo: boolean; canRedo: boolean }
{
    return {
        canUndo: getCanUndo(),
        canRedo: getCanRedo()
    };
}

function modifySlide(slideId: string, modifier: (slide: Slide) => Slide): void
{
    dispatch(
        modifyPresentationSlide,
        {
            slideId,
            modifier
        }
    );
}

function setActiveSlide(slideId: string): void
{
    const slideExists = currentPresentation?.slides.some(
        slide => slide.id === slideId
    );

    if (!slideExists || slideId === activeSlideId)
    {
        return;
    }

    activeSlideId = slideId;
    notifyChange();
}

function getActiveSlideId(): string | null
{
    return activeSlideId;
}

function setPreviewMode(mode: boolean): void
{
    if (mode === previewMode)
    {
        return;
    }

    if (mode && getSlideCount() === 0)
    {
        return;
    }

    previewMode = mode;

    if (mode)
    {
        previewSlideIndex = 0;
    }

    notifyChange();
}

function getPreviewMode(): boolean
{
    return previewMode;
}

function setPreviewSlideIndex(index: number): void
{
    const newIndex = clampPreviewIndex(index);

    if (newIndex === previewSlideIndex)
    {
        return;
    }

    previewSlideIndex = newIndex;
    notifyChange();
}

function getPreviewSlideIndex(): number
{
    return previewSlideIndex;
}

function handleKeyboardEvent(event: KeyboardEvent): void
{
    if (event.key === 'Escape')
    {
        if (previewMode)
        {
            setPreviewMode(false);
        }
        else if (pendingDeleteSlideId)
        {
            cancelSlideDeletion();
        }

        return;
    }

    if (previewMode)
    {
        if (event.key === 'ArrowRight' || event.key === 'PageDown')
        {
            event.preventDefault();
            setPreviewSlideIndex(previewSlideIndex + 1);
        }
        else if (event.key === 'ArrowLeft' || event.key === 'PageUp')
        {
            event.preventDefault();
            setPreviewSlideIndex(previewSlideIndex - 1);
        }

        return;
    }

    const target = event.target as HTMLElement | null;
    const isInput = target && (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
    );

    if (isInput)
    {
        return;
    }

    const isModifierPressed = event.ctrlKey;
    if (!isModifierPressed)
    {
        return;
    }

    const isUndoKey = !event.shiftKey && (event.code === 'KeyZ');
    const isRedoKey = (!event.shiftKey && (event.code === 'KeyY')) || (event.shiftKey && (event.code === 'KeyZ'));

    if (isUndoKey)
    {
        event.preventDefault();
        undo();
    }
    else if (isRedoKey)
    {
        event.preventDefault();
        redo();
    }
}

function addKeyboardListener(): void
{
    window.addEventListener('keydown', handleKeyboardEvent);
}

function addNewSlide(id: string, name?: string): void
{
    if (!currentPresentation)
    {
        console.error(
            'State is not initialized! Call setInitialState first.'
        );

        return;
    }

    activeSlideId = id;

    dispatch(
        (
            presentation: Presentation,
            params: { id: string; name?: string }
        ) => addSlide(presentation, params.id, params.name),
        { id, name }
    );
}

function findNextActiveSlideId(
    presentation: Presentation,
    removedIds: string[],
    currentId: string | null
): string | null
{
    if (currentId === null || !removedIds.includes(currentId))
    {
        return currentId;
    }

    const slides = presentation.slides;
    const currentIndex = slides.findIndex(slide => slide.id === currentId);
    const isKept = (slide: Slide): boolean => !removedIds.includes(slide.id);

    const following = slides.slice(currentIndex + 1).find(isKept);

    if (following)
    {
        return following.id;
    }

    const preceding = slides.slice(0, currentIndex).reverse().find(isKept);

    return preceding?.id ?? null;
}

function deleteSlides(slideIds: string[]): void
{
    if (!currentPresentation)
    {
        console.error(
            'State is not initialized! Call setInitialState first.'
        );

        return;
    }

    activeSlideId = findNextActiveSlideId(
        currentPresentation,
        slideIds,
        activeSlideId
    );

    dispatch(removeSlides, slideIds);
}

function requestSlideDeletion(slideId: string): void
{
    pendingDeleteSlideId = slideId;
    reconcileState();
    notifyChange();
}

function cancelSlideDeletion(): void
{
    if (pendingDeleteSlideId === null)
    {
        return;
    }

    pendingDeleteSlideId = null;
    notifyChange();
}

function confirmSlideDeletion(): void
{
    const slideId = pendingDeleteSlideId;

    if (slideId === null)
    {
        return;
    }

    pendingDeleteSlideId = null;
    deleteSlides([slideId]);
}

function getPendingDeleteSlideId(): string | null
{
    return pendingDeleteSlideId;
}

function addTextToSlide(
    slideId: string,
    objectId: string,
    position: Point,
    size: Size,
    text: string,
    textStyle: TextStyle
): void
{
    modifySlide(
        slideId,
        slide => addTextObject(
            slide,
            {
                objectId,
                position,
                size,
                text,
                textStyle
            }
        )
    );
}

function addImageToSlide(
    slideId: string,
    objectId: string,
    position: Point,
    size: Size,
    src: string
): void
{
    modifySlide(
        slideId,
        slide => addMediaObject(
            slide,
            {
                objectId,
                position,
                size,
                src,
                mediaType: 'image'
            }
        )
    );
}

function applyBackgroundToSlide(slide: Slide, background: Background): Slide
{
    switch (background.type)
    {
        case 'color':
            return setSlideBackgroundColor(slide, background.color);
        case 'image':
            return setSlideBackgroundImage(slide, background.src);
        case 'gradient':
            return setGradientBackground(slide, background.colors, background.angle);
    }
}

function changeSlideBackground(slideId: string, background: Background): void
{
    modifySlide(
        slideId,
        slide => applyBackgroundToSlide(slide, background)
    );
}

function changeAllSlidesBackground(background: Background): void
{
    dispatch((presentation: Presentation) => ({
        ...presentation,
        slides: presentation.slides.map(slide =>
            applyBackgroundToSlide(slide, background)
        )
    }));
}

export {
    setInitialState,
    getState,
    dispatch,

    undo,
    redo,
    getCanUndo,
    getCanRedo,
    getHistoryState,

    addEditorChangeHandler,

    setActiveSlide,
    getActiveSlideId,

    setPreviewMode,
    getPreviewMode,

    setPreviewSlideIndex,
    getPreviewSlideIndex,
    addKeyboardListener,

    addNewSlide,
    deleteSlides,
    requestSlideDeletion,
    cancelSlideDeletion,
    confirmSlideDeletion,
    getPendingDeleteSlideId,

    addTextToSlide,
    addImageToSlide,

    changeSlideBackground,
    changeAllSlidesBackground,
};