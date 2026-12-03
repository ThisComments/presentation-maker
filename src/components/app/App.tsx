import { useState, useEffect } from 'react';
import type { Presentation } from '../../types/presentation.js';
import { dispatch, getActiveSlideId, getPreviewMode, setPreviewMode } from '../../editor.js';
import { useHistoryUI } from '../../hooks/useHistoryUI.js';
import { Toolbar } from '../toolbar/Toolbar.js';
import { ActionBar } from '../actionBar/ActionBar.js';
import { SlideList } from '../slideList/SlideList.js';
import { Workspace } from '../workspace/Workspace.js';
import { PreviewOverlay } from '../previewOverlay/PreviewOverlay.js';
import styles from './App.module.css';
import { DraftTextStyle } from '../textStylePanel/TextStylePanel.js';
import { modifySlide } from '../../functions/presentation.js';
import { Slide } from '../../types/slide.js';
import { updateTextObjectStyle } from '../../functions/objects.js';

type AppProps = {
    presentation: Presentation;
}

function App({ 
    presentation 
}: AppProps)
{
    const { canUndo, canRedo, onUndo, onRedo } = useHistoryUI();

    const activeSlideId = getActiveSlideId();
    const activeSlide = presentation.slides.find(s => s.id === activeSlideId)
        || presentation.slides[0];

    const [selectedObjectIds, setSelectedObjectIds] = useState<string[]>([]);

    useEffect(() => {
        setSelectedObjectIds([]);
    }, [activeSlide?.id]);

    const [draftTextStyle, setDraftStyle] = useState<DraftTextStyle>(null);

    useEffect(() => {
        if (draftTextStyle)
        {
            dispatch(modifySlide, {
                slideId: draftTextStyle.slideId,
                modifier: (currentSlide: Slide) =>
                    updateTextObjectStyle(currentSlide, draftTextStyle.objectId, draftTextStyle.style)
            });
        }
        setDraftStyle(null);
    }, [selectedObjectIds])

    useEffect(() => {
        if (!activeSlide)
        {
            setSelectedObjectIds([]);
            return;
        }

        setSelectedObjectIds(prev => {
            const filtered = prev.filter(id =>
                activeSlide.objects.some(obj => obj.id === id)
            );
            return filtered.length === prev.length ? prev : filtered;
        });
    }, [activeSlide]);

    if (getPreviewMode())
    {
        return (
            <PreviewOverlay
                presentation={presentation}
                onClose={() => setPreviewMode(false)}
            />
        );
    }

    return (
        <div className={styles.app}>
            <Toolbar presentation={presentation} />

            <ActionBar
                slide={activeSlide}
                selectedObjectIds={selectedObjectIds}
                draftTextStyle={draftTextStyle}
                setDraftStyle={setDraftStyle}
                canUndo={canUndo}
                canRedo={canRedo}
                onUndo={onUndo}
                onRedo={onRedo}
            />

            <div className={styles.main}>
                <SlideList presentation={presentation} />
                <Workspace
                    slide={activeSlide}
                    draftTextStyle={draftTextStyle}
                    selectedObjectIds={selectedObjectIds}
                    setSelectedObjectIds={setSelectedObjectIds}
                />
            </div>
        </div>
    );
}

export { App };