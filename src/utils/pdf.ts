import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { SLIDE_WIDTH, SLIDE_HEIGHT, DEFAULT_COLOR } from '../constants.js';

function nextFrame(): Promise<void>
{
    return new Promise(resolve => {
        requestAnimationFrame(() => resolve());
    });
}

async function waitForImages(container: HTMLElement): Promise<void>
{
    const images = Array.from(container.querySelectorAll('img'));

    await Promise.all(
        images.map(img =>
        {
            if (img.complete)
            {
                return Promise.resolve();
            }

            return new Promise<void>(resolve => {
                img.addEventListener('load', () => resolve(), { once: true });
                img.addEventListener('error', () => resolve(), { once: true });
            });
        })
    );
}

function prepareSlideForCanvas(slideElement: HTMLElement): void
{
    slideElement.style.width = `${SLIDE_WIDTH}px`;
    slideElement.style.height = `${SLIDE_HEIGHT}px`;

    const allElements = Array.from(slideElement.querySelectorAll('*')) as HTMLElement[];
    for (const el of allElements)
    {
        if (el.style.fontSize)
        {
            el.style.fontSize = getComputedStyle(el).fontSize;
        }
    }

    const images = Array.from(slideElement.querySelectorAll('img'));
    for (const img of images)
    {
        const parent = img.parentElement;
        if (!parent) continue;

        const boxWidth = parent.clientWidth;
        const boxHeight = parent.clientHeight;
        const { naturalWidth, naturalHeight } = img;

        if (boxWidth <= 0 || boxHeight <= 0 || naturalWidth <= 0 || naturalHeight <= 0)
        {
            continue;
        }

        const scale = Math.min(boxWidth / naturalWidth, boxHeight / naturalHeight);
        const renderWidth = naturalWidth * scale;
        const renderHeight = naturalHeight * scale;

        img.style.width = `${renderWidth}px`;
        img.style.height = `${renderHeight}px`;
        img.style.marginLeft = `${(boxWidth - renderWidth) / 2}px`;
        img.style.marginTop = `${(boxHeight - renderHeight) / 2}px`;
        img.style.objectFit = 'fill';
    }
}

async function exportContainerSlidesToPdf(
    container: HTMLElement,
    fileName: string,
    isCancelled: () => boolean
): Promise<void>
{
    await nextFrame();
    await nextFrame();
    await document.fonts?.ready;
    await waitForImages(container);

    if (isCancelled()) return;

    const slideElements = Array.from(container.children) as HTMLElement[];
    const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [SLIDE_WIDTH, SLIDE_HEIGHT],
        hotfixes: ['px_scaling'],
        compress: true
    });

    for (let i = 0; i < slideElements.length; i++)
    {
        if (isCancelled()) return;

        prepareSlideForCanvas(slideElements[i]);

        if (i > 0)
        {
            pdf.addPage([SLIDE_WIDTH, SLIDE_HEIGHT], 'landscape');
        }

        const canvas = await html2canvas(slideElements[i], {
            width: SLIDE_WIDTH,
            height: SLIDE_HEIGHT,
            scale: 2,
            useCORS: true,
            backgroundColor: DEFAULT_COLOR
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.92);
        pdf.addImage(imgData, 'JPEG', 0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);
    }

    pdf.save(`${fileName.trim() || 'presentation'}.pdf`);
}

export { exportContainerSlidesToPdf };
