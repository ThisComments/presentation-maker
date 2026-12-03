import { useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import type { Presentation } from '../types/presentation.js';
import { SLIDE_WIDTH } from '../constants.js';
import { exportContainerSlidesToPdf } from '../utils/pdf.js';
import { SlidePreview } from '../components/slidePreview/SlidePreview.js';

function usePdfExport()
{
    const [pendingPresentation, setPendingPresentation] = useState<Presentation | null>(null);

    const exportToPdf = useCallback((presentation: Presentation) => {
        if (presentation.slides.length === 0)
        {
            return;
        }

        setPendingPresentation(presentation);
    }, []);

    useEffect(() => {
        if (!pendingPresentation)
        {
            return;
        }

        let cancelled = false;

        const container = document.createElement('div');
        container.style.cssText = `position: fixed; left: -10000px; top: 0; width: ${SLIDE_WIDTH}px; pointer-events: none;`;
        document.body.appendChild(container);

        const root = createRoot(container);

        async function runExport(): Promise<void>
        {
            try
            {
                root.render(
                    <>
                        {pendingPresentation!.slides.map(slide => (
                            <SlidePreview key={slide.id} slide={slide} />
                        ))}
                    </>
                );

                await exportContainerSlidesToPdf(
                    container,
                    pendingPresentation!.name,
                    () => cancelled
                );
            }
            catch (error)
            {
                if (!cancelled)
                {
                    console.error(error);
                    window.alert('Не удалось экспортировать презентацию в PDF');
                }
            }
            finally
            {
                root.unmount();
                container.remove();

                if (!cancelled)
                {
                    setPendingPresentation(null);
                }
            }
        }

        void runExport();

        return () => {
            cancelled = true;
        };
    }, [pendingPresentation]);

    return {
        exportToPdf,
        isExporting: pendingPresentation !== null
    };
}

export { usePdfExport };