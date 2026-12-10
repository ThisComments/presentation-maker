import {
    createSlice,
    current,
    isDraft,
    type Draft,
    type PayloadAction,
} from '@reduxjs/toolkit';
import type { Presentation } from '../../types/presentation.js';
import type { Background, Slide } from '../../types/slide.js';
import type { Point, Size, TextStyle } from '../../types/objects.js';
import {
    updatePresentationName as updatePresentationNameFn,
    modifySlide as modifyPresentationSlide,
} from '../../functions/presentation.js';
import {
    addSlide as addSlideFn,
    removeSlides as removeSlidesFn,
    moveSlide as moveSlideFn,
    duplicateSlide as duplicateSlideFn,
    setSlideBackgroundColor,
    setSlideBackgroundImage,
    setGradientBackground,
} from '../../functions/slide.js';
import {
    addTextObject as addTextObjectFn,
    addMediaObject as addMediaObjectFn,
    removeObject as removeObjectFn,
    moveObject as moveObjectFn,
    resizeObject as resizeObjectFn,
    updateTextObjectStyle as updateTextObjectStyleFn,
} from '../../functions/objects.js';

type DraftTextStyle = {
    slideId: string;
    objectId: string;
    style: TextStyle;
} | null;

interface PresentationState {
    presentation: Presentation | null;
    past: Presentation[];
    future: Presentation[];
    activeSlideId: string | null;
    selectedObjectIds: string[];
    draftTextStyle: DraftTextStyle;
    pendingDeleteSlideId: string | null;
    isPreviewMode: boolean;
    previewSlideIndex: number;
}

const initialState: PresentationState = {
    presentation: null,
    past: [],
    future: [],
    activeSlideId: null,
    selectedObjectIds: [],
    draftTextStyle: null,
    pendingDeleteSlideId: null,
    isPreviewMode: false,
    previewSlideIndex: 0,
};

function unwrapPresentation(
    presentation: Presentation | Draft<Presentation>
): Presentation
{
    return isDraft(presentation) ? current(presentation) : presentation;
}

function clampPreviewIndex(index: number, slideCount: number): number
{
    if (slideCount === 0)
    {
        return 0;
    }

    const wholeIndex = Math.trunc(index) || 0;

    return Math.min(Math.max(wholeIndex, 0), slideCount - 1);
}

function areArraysEqual(a: readonly string[], b: readonly string[]): boolean
{
    if (a.length !== b.length)
    {
        return false;
    }

    for (let i = 0; i < a.length; i++)
    {
        if (a[i] !== b[i])
        {
            return false;
        }
    }

    return true;
}

function isTextStyleEqual(a: TextStyle, b: TextStyle): boolean
{
    return (
        a.fontFamily === b.fontFamily &&
        a.fontSize === b.fontSize &&
        a.color === b.color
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

function commitPresentationChange(
    state: Draft<PresentationState>,
    updater: (presentation: Presentation) => Presentation
): void
{
    if (!state.presentation)
    {
        return;
    }

    const currentPresentation = unwrapPresentation(state.presentation);
    const nextPresentation = updater(currentPresentation);

    if (nextPresentation === currentPresentation)
    {
        return;
    }

    state.past.push(currentPresentation);
    state.future = [];
    state.presentation = nextPresentation;
}

function flushDraftTextStyle(state: Draft<PresentationState>): void
{
    const draft = state.draftTextStyle;

    if (!draft || !state.presentation)
    {
        state.draftTextStyle = null;
        return;
    }

    const slide = state.presentation.slides.find(s => s.id === draft.slideId);
    const object = slide?.objects.find(obj => obj.id === draft.objectId);

    if (
        object &&
        object.type === 'text' &&
        !isTextStyleEqual(object.textStyle, draft.style)
    )
    {
        const { slideId, objectId, style } = unwrapDraft(draft);

        commitPresentationChange(state, presentation =>
            modifyPresentationSlide(presentation, {
                slideId,
                modifier: currentSlide =>
                    updateTextObjectStyleFn(currentSlide, objectId, style),
            })
        );
    }

    state.draftTextStyle = null;
}

function unwrapDraft(
    draft: NonNullable<DraftTextStyle> | Draft<NonNullable<DraftTextStyle>>
): NonNullable<DraftTextStyle>
{
    return {
        slideId: draft.slideId,
        objectId: draft.objectId,
        style: {
            fontFamily: draft.style.fontFamily,
            fontSize: draft.style.fontSize,
            color: draft.style.color,
        },
    };
}

function reconcileState(state: Draft<PresentationState>): void
{
    const slides = state.presentation?.slides ?? [];

    if (!slides.some(slide => slide.id === state.activeSlideId))
    {
        state.activeSlideId = slides[0]?.id ?? null;
    }

    if (!slides.some(slide => slide.id === state.pendingDeleteSlideId))
    {
        state.pendingDeleteSlideId = null;
    }

    const activeSlide = slides.find(slide => slide.id === state.activeSlideId);

    if (!activeSlide)
    {
        state.selectedObjectIds = [];
    }
    else
    {
        const filteredIds = state.selectedObjectIds.filter(id =>
            activeSlide.objects.some(obj => obj.id === id)
        );

        if (filteredIds.length !== state.selectedObjectIds.length)
        {
            state.selectedObjectIds = filteredIds;
        }
    }

    if (
        state.draftTextStyle &&
        (
            state.draftTextStyle.slideId !== state.activeSlideId ||
            !activeSlide?.objects.some(
                obj => obj.id === state.draftTextStyle?.objectId && obj.type === 'text'
            )
        )
    )
    {
        state.draftTextStyle = null;
    }

    state.previewSlideIndex = clampPreviewIndex(
        state.previewSlideIndex,
        slides.length
    );

    if (slides.length === 0)
    {
        state.isPreviewMode = false;
    }
}

function applyDeleteSlides(
    state: Draft<PresentationState>,
    slideIds: string[]
): void
{
    if (!state.presentation)
    {
        return;
    }

    if (state.draftTextStyle && slideIds.includes(state.draftTextStyle.slideId))
    {
        state.draftTextStyle = null;
    }
    else
    {
        flushDraftTextStyle(state);
    }

    const currentPresentation = unwrapPresentation(state.presentation);
    state.activeSlideId = findNextActiveSlideId(
        currentPresentation,
        slideIds,
        state.activeSlideId
    );

    commitPresentationChange(state, presentation =>
        removeSlidesFn(presentation, slideIds)
    );
    reconcileState(state);
}

const presentationSlice = createSlice({
    name: 'presentation',
    initialState,
    reducers: {
        setPresentation: (state, action: PayloadAction<Presentation>) => {
            state.presentation = action.payload;
            state.past = [];
            state.future = [];
            state.activeSlideId = action.payload.slides[0]?.id ?? null;
            state.selectedObjectIds = [];
            state.draftTextStyle = null;
            state.pendingDeleteSlideId = null;
            state.isPreviewMode = false;
            state.previewSlideIndex = 0;
        },

        updatePresentationName: (state, action: PayloadAction<string>) => {
            if (!state.presentation)
            {
                return;
            }

            flushDraftTextStyle(state);
            commitPresentationChange(state, presentation =>
                updatePresentationNameFn(presentation, action.payload)
            );
        },

        undo: (state) => {
            if (state.draftTextStyle)
            {
                flushDraftTextStyle(state);
            }

            if (state.past.length === 0 || !state.presentation)
            {
                return;
            }

            const previous = state.past[state.past.length - 1];
            state.past = state.past.slice(0, -1);
            state.future.unshift(unwrapPresentation(state.presentation));
            state.presentation = previous;

            reconcileState(state);
        },

        redo: (state) => {
            state.draftTextStyle = null;

            if (state.future.length === 0 || !state.presentation)
            {
                return;
            }

            const next = state.future[0];
            state.future = state.future.slice(1);
            state.past.push(unwrapPresentation(state.presentation));
            state.presentation = next;

            reconcileState(state);
        },

        setActiveSlide: (state, action: PayloadAction<string>) => {
            const slideExists = state.presentation?.slides.some(
                slide => slide.id === action.payload
            );

            if (!slideExists || action.payload === state.activeSlideId)
            {
                return;
            }

            flushDraftTextStyle(state);
            state.activeSlideId = action.payload;
            state.selectedObjectIds = [];
        },

        addSlide: (
            state,
            action: PayloadAction<{ id: string; name?: string }>
        ) => {
            if (!state.presentation)
            {
                return;
            }

            flushDraftTextStyle(state);
            state.activeSlideId = action.payload.id;
            state.selectedObjectIds = [];

            commitPresentationChange(state, presentation =>
                addSlideFn(presentation, action.payload.id, action.payload.name)
            );
            reconcileState(state);
        },

        deleteSlides: (state, action: PayloadAction<string[]>) => {
            applyDeleteSlides(state, action.payload);
        },

        requestSlideDeletion: (state, action: PayloadAction<string>) => {
            state.pendingDeleteSlideId = action.payload;
            reconcileState(state);
        },

        cancelSlideDeletion: (state) => {
            state.pendingDeleteSlideId = null;
        },

        confirmSlideDeletion: (state) => {
            const slideId = state.pendingDeleteSlideId;

            if (slideId === null)
            {
                return;
            }

            state.pendingDeleteSlideId = null;
            applyDeleteSlides(state, [slideId]);
        },

        moveSlide: (
            state,
            action: PayloadAction<{ slideId: string; newIndex: number }>
        ) => {
            if (!state.presentation)
            {
                return;
            }

            flushDraftTextStyle(state);
            commitPresentationChange(state, presentation =>
                moveSlideFn(
                    presentation,
                    action.payload.slideId,
                    action.payload.newIndex
                )
            );
            reconcileState(state);
        },

        duplicateSlide: (
            state,
            action: PayloadAction<{ slideId: string; newSlideId: string }>
        ) => {
            if (!state.presentation)
            {
                return;
            }

            flushDraftTextStyle(state);
            commitPresentationChange(state, presentation =>
                duplicateSlideFn(
                    presentation,
                    action.payload.slideId,
                    () => action.payload.newSlideId
                )
            );
            state.activeSlideId = action.payload.newSlideId;
            state.selectedObjectIds = [];
            reconcileState(state);
        },

        changeSlideBackground: (
            state,
            action: PayloadAction<{ slideId: string; background: Background }>
        ) => {
            if (!state.presentation)
            {
                return;
            }

            flushDraftTextStyle(state);
            commitPresentationChange(state, presentation =>
                modifyPresentationSlide(presentation, {
                    slideId: action.payload.slideId,
                    modifier: slide =>
                        applyBackgroundToSlide(slide, action.payload.background),
                })
            );
            reconcileState(state);
        },

        changeAllSlidesBackground: (
            state,
            action: PayloadAction<Background>
        ) => {
            if (!state.presentation)
            {
                return;
            }

            flushDraftTextStyle(state);
            commitPresentationChange(state, presentation => ({
                ...presentation,
                slides: presentation.slides.map(slide =>
                    applyBackgroundToSlide(slide, action.payload)
                ),
            }));
            reconcileState(state);
        },

        addTextObject: (
            state,
            action: PayloadAction<{
                slideId: string;
                objectId: string;
                position: Point;
                size: Size;
                text: string;
                textStyle: TextStyle;
            }>
        ) => {
            if (!state.presentation)
            {
                return;
            }

            flushDraftTextStyle(state);
            commitPresentationChange(state, presentation =>
                modifyPresentationSlide(presentation, {
                    slideId: action.payload.slideId,
                    modifier: slide =>
                        addTextObjectFn(slide, {
                            objectId: action.payload.objectId,
                            position: action.payload.position,
                            size: action.payload.size,
                            text: action.payload.text,
                            textStyle: action.payload.textStyle,
                        }),
                })
            );
            reconcileState(state);
        },

        addImageObject: (
            state,
            action: PayloadAction<{
                slideId: string;
                objectId: string;
                position: Point;
                size: Size;
                src: string;
            }>
        ) => {
            if (!state.presentation)
            {
                return;
            }

            flushDraftTextStyle(state);
            commitPresentationChange(state, presentation =>
                modifyPresentationSlide(presentation, {
                    slideId: action.payload.slideId,
                    modifier: slide =>
                        addMediaObjectFn(slide, {
                            objectId: action.payload.objectId,
                            position: action.payload.position,
                            size: action.payload.size,
                            src: action.payload.src,
                            mediaType: 'image',
                        }),
                })
            );
            reconcileState(state);
        },

        removeObjects: (
            state,
            action: PayloadAction<{ slideId: string; objectIds: string[] }>
        ) => {
            if (!state.presentation || action.payload.objectIds.length === 0)
            {
                return;
            }

            if (
                state.draftTextStyle &&
                state.draftTextStyle.slideId === action.payload.slideId &&
                action.payload.objectIds.includes(state.draftTextStyle.objectId)
            )
            {
                state.draftTextStyle = null;
            }
            else
            {
                flushDraftTextStyle(state);
            }

            commitPresentationChange(state, presentation =>
                modifyPresentationSlide(presentation, {
                    slideId: action.payload.slideId,
                    modifier: slide =>
                        action.payload.objectIds.reduce(
                            (acc, id) => removeObjectFn(acc, id),
                            slide
                        ),
                })
            );
            reconcileState(state);
        },

        moveObjects: (
            state,
            action: PayloadAction<{
                slideId: string;
                positions: Record<string, Point>;
            }>
        ) => {
            if (!state.presentation)
            {
                return;
            }

            flushDraftTextStyle(state);
            commitPresentationChange(state, presentation =>
                modifyPresentationSlide(presentation, {
                    slideId: action.payload.slideId,
                    modifier: slide =>
                        Object.entries(action.payload.positions).reduce(
                            (acc, [objectId, position]) =>
                                moveObjectFn(acc, objectId, position),
                            slide
                        ),
                })
            );
            reconcileState(state);
        },

        resizeObject: (
            state,
            action: PayloadAction<{
                slideId: string;
                objectId: string;
                size: Size;
                position?: Point;
            }>
        ) => {
            if (!state.presentation)
            {
                return;
            }

            flushDraftTextStyle(state);
            commitPresentationChange(state, presentation =>
                modifyPresentationSlide(presentation, {
                    slideId: action.payload.slideId,
                    modifier: slide => {
                        let updated = resizeObjectFn(
                            slide,
                            action.payload.objectId,
                            action.payload.size
                        );

                        if (action.payload.position)
                        {
                            updated = moveObjectFn(
                                updated,
                                action.payload.objectId,
                                action.payload.position
                            );
                        }

                        return updated;
                    },
                })
            );
            reconcileState(state);
        },

        updateTextObjectStyle: (
            state,
            action: PayloadAction<{
                slideId: string;
                objectId: string;
                style: TextStyle;
            }>
        ) => {
            if (!state.presentation)
            {
                return;
            }

            state.draftTextStyle = null;
            commitPresentationChange(state, presentation =>
                modifyPresentationSlide(presentation, {
                    slideId: action.payload.slideId,
                    modifier: slide =>
                        updateTextObjectStyleFn(
                            slide,
                            action.payload.objectId,
                            action.payload.style
                        ),
                })
            );
            reconcileState(state);
        },

        setSelectedObjectIds: (state, action: PayloadAction<string[]>) => {
            if (areArraysEqual(state.selectedObjectIds, action.payload))
            {
                return;
            }

            flushDraftTextStyle(state);
            state.selectedObjectIds = action.payload;
            reconcileState(state);
        },

        toggleObjectSelection: (state, action: PayloadAction<string>) => {
            flushDraftTextStyle(state);

            const exists = state.selectedObjectIds.includes(action.payload);
            state.selectedObjectIds = exists
                ? state.selectedObjectIds.filter(id => id !== action.payload)
                : [...state.selectedObjectIds, action.payload];

            reconcileState(state);
        },

        clearSelection: (state) => {
            if (
                state.selectedObjectIds.length === 0 &&
                state.draftTextStyle === null
            )
            {
                return;
            }

            flushDraftTextStyle(state);
            state.selectedObjectIds = [];
        },

        setDraftTextStyle: (state, action: PayloadAction<DraftTextStyle>) => {
            if (
                action.payload &&
                action.payload.slideId !== state.activeSlideId
            )
            {
                return;
            }

            state.draftTextStyle = action.payload;
        },

        commitDraftTextStyle: (state) => {
            flushDraftTextStyle(state);
            reconcileState(state);
        },

        setPreviewMode: (state, action: PayloadAction<boolean>) => {
            const slideCount = state.presentation?.slides.length ?? 0;

            if (action.payload === state.isPreviewMode)
            {
                return;
            }

            if (action.payload && slideCount === 0)
            {
                return;
            }

            if (action.payload)
            {
                flushDraftTextStyle(state);
                state.previewSlideIndex = 0;
            }

            state.isPreviewMode = action.payload;
        },

        setPreviewSlideIndex: (state, action: PayloadAction<number>) => {
            const slideCount = state.presentation?.slides.length ?? 0;
            state.previewSlideIndex = clampPreviewIndex(
                action.payload,
                slideCount
            );
        },
    },
});

export const {
    setPresentation,
    updatePresentationName,
    undo,
    redo,
    setActiveSlide,
    addSlide,
    deleteSlides,
    requestSlideDeletion,
    cancelSlideDeletion,
    confirmSlideDeletion,
    moveSlide,
    duplicateSlide,
    changeSlideBackground,
    changeAllSlidesBackground,
    addTextObject,
    addImageObject,
    removeObjects,
    moveObjects,
    resizeObject,
    updateTextObjectStyle,
    setSelectedObjectIds,
    toggleObjectSelection,
    clearSelection,
    setDraftTextStyle,
    commitDraftTextStyle,
    setPreviewMode,
    setPreviewSlideIndex,
} = presentationSlice.actions;

export type { DraftTextStyle, PresentationState };
export default presentationSlice.reducer;
