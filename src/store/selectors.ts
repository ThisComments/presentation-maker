import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from './index.js';
import type { Presentation } from '../types/presentation.js';
import type { Slide } from '../types/slide.js';
import type { SlideObject, TextObject, TextStyle } from '../types/objects.js';
import type { DraftTextStyle } from './slices/presentationSlice.js';

const EMPTY_SLIDES: Slide[] = [];
const EMPTY_OBJECTS: SlideObject[] = [];

const selectPresentation = (state: RootState): Presentation | null =>
    state.presentation.presentation;

const selectPresentationName = (state: RootState): string =>
    state.presentation.presentation?.name ?? '';

const selectSlides = (state: RootState): Slide[] =>
    state.presentation.presentation?.slides ?? EMPTY_SLIDES;

const selectHasSlides = (state: RootState): boolean =>
    (state.presentation.presentation?.slides.length ?? 0) > 0;

const selectActiveSlideId = (state: RootState): string | null =>
    state.presentation.activeSlideId;

const selectActiveSlide = createSelector(
    [selectSlides, selectActiveSlideId],
    (slides, activeSlideId): Slide | undefined =>
        slides.find(slide => slide.id === activeSlideId) ?? slides[0]
);

const selectSelectedObjectIds = (state: RootState): string[] =>
    state.presentation.selectedObjectIds;

const selectHasSelectedObjects = (state: RootState): boolean =>
    state.presentation.selectedObjectIds.length > 0;

const selectSelectedObjects = createSelector(
    [selectActiveSlide, selectSelectedObjectIds],
    (slide, selectedObjectIds): SlideObject[] => {
        if (!slide || selectedObjectIds.length === 0)
        {
            return EMPTY_OBJECTS;
        }

        return slide.objects.filter(obj => selectedObjectIds.includes(obj.id));
    }
);

const selectSelectedTextObject = createSelector(
    [selectSelectedObjects],
    (selectedObjects): TextObject | null =>
        selectedObjects.length === 1 && selectedObjects[0].type === 'text'
            ? selectedObjects[0]
            : null
);

const selectDraftTextStyle = (state: RootState): DraftTextStyle =>
    state.presentation.draftTextStyle;

const selectIsObjectSelected = (state: RootState, objectId: string): boolean =>
    state.presentation.selectedObjectIds.includes(objectId);

const selectObjectDraftTextStyle = (
    state: RootState,
    objectId: string
): TextStyle | null => {
    const draft = state.presentation.draftTextStyle;
    return draft && draft.objectId === objectId ? draft.style : null;
};

const selectCanUndo = (state: RootState): boolean =>
    state.presentation.past.length > 0 ||
    state.presentation.draftTextStyle !== null;

const selectCanRedo = (state: RootState): boolean =>
    state.presentation.future.length > 0;

const selectPendingDeleteSlideId = (state: RootState): string | null =>
    state.presentation.pendingDeleteSlideId;

const selectPendingDeleteSlide = createSelector(
    [selectSlides, selectPendingDeleteSlideId],
    (slides, pendingDeleteSlideId): Slide | undefined =>
        pendingDeleteSlideId
            ? slides.find(slide => slide.id === pendingDeleteSlideId)
            : undefined
);

const selectIsPreviewMode = (state: RootState): boolean =>
    state.presentation.isPreviewMode;

const selectPreviewSlideIndex = (state: RootState): number =>
    state.presentation.previewSlideIndex;

const selectPreviewSlide = createSelector(
    [selectSlides, selectPreviewSlideIndex],
    (slides, index): Slide | undefined => slides[index]
);

export {
    selectPresentation,
    selectPresentationName,
    selectSlides,
    selectHasSlides,
    selectActiveSlideId,
    selectActiveSlide,
    selectSelectedObjectIds,
    selectHasSelectedObjects,
    selectSelectedObjects,
    selectSelectedTextObject,
    selectDraftTextStyle,
    selectIsObjectSelected,
    selectObjectDraftTextStyle,
    selectCanUndo,
    selectCanRedo,
    selectPendingDeleteSlideId,
    selectPendingDeleteSlide,
    selectIsPreviewMode,
    selectPreviewSlideIndex,
    selectPreviewSlide,
};
