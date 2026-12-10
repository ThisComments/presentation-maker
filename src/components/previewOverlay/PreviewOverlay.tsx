import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import {
    selectPreviewSlide,
    selectPreviewSlideIndex,
    selectSlides,
} from '../../store/selectors.js';
import {
    setPreviewMode,
    setPreviewSlideIndex,
} from '../../store/slices/presentationSlice.js';
import { SlidePreview } from '../slidePreview/SlidePreview.js';
import { Button } from '../ui/button/Button.js';
import styles from './PreviewOverlay.module.css';

function PreviewOverlay()
{
    const dispatch = useAppDispatch();
    const slides = useAppSelector(selectSlides);
    const currentIndex = useAppSelector(selectPreviewSlideIndex);
    const slide = useAppSelector(selectPreviewSlide);

    const slideCount = slides.length;

    return (
        <div className={styles.overlay}>
            <div className={styles.stage}>
                {slide ? (
                    <SlidePreview slide={slide} className={styles.slide} />
                ) : (
                    <p className={styles.empty}>В презентации нет слайдов</p>
                )}
            </div>

            <div className={styles.controls}>
                <Button
                    text="Назад"
                    disabled={currentIndex <= 0}
                    onClick={() =>
                        dispatch(setPreviewSlideIndex(currentIndex - 1))
                    }
                />
                <span className={styles.counter}>
                    {slideCount === 0 ? 0 : currentIndex + 1} / {slideCount}
                </span>
                <Button
                    text="Вперёд"
                    disabled={currentIndex >= slideCount - 1}
                    onClick={() =>
                        dispatch(setPreviewSlideIndex(currentIndex + 1))
                    }
                />
                <Button
                    text="Закрыть"
                    variant="danger"
                    className={styles.close}
                    onClick={() => dispatch(setPreviewMode(false))}
                />
            </div>
        </div>
    );
}

export { PreviewOverlay };
