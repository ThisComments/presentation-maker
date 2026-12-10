import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import {
    selectActiveSlideId,
    selectPendingDeleteSlide,
    selectSlides,
} from '../../store/selectors.js';
import {
    cancelSlideDeletion,
    confirmSlideDeletion,
    requestSlideDeletion,
    setActiveSlide,
} from '../../store/slices/presentationSlice.js';
import { SlidePreview } from '../slidePreview/SlidePreview.js';
import { ConfirmDeleteDialog } from '../confirmDeleteDialog/ConfirmDeleteDialog.js';
import { Button } from '../ui/button/Button.js';
import styles from './SlideList.module.css';

function SlideList()
{
    const dispatch = useAppDispatch();
    const slides = useAppSelector(selectSlides);
    const activeSlideId = useAppSelector(selectActiveSlideId);
    const pendingSlide = useAppSelector(selectPendingDeleteSlide);

    return (
        <div className={styles.sidebar}>
            {slides.length === 0 && (
                <p className={styles.empty}>Слайдов пока нет</p>
            )}

            <ol className={styles.list}>
                {slides.map((slide, index) => {
                    const isActive = slide.id === activeSlideId;

                    return (
                        <li key={slide.id} className={styles.item}>
                            <div
                                className={`${styles.thumbnail} ${isActive ? styles.active : ''}`}
                            >
                                <SlidePreview slide={slide} />
                                <button
                                    type="button"
                                    className={styles.select}
                                    onClick={() => dispatch(setActiveSlide(slide.id))}
                                />
                            </div>

                            <div className={styles.footer}>
                                <span className={styles.name}>
                                    {index + 1}. {slide.name}
                                </span>
                                <Button
                                    text="Удалить"
                                    variant="danger"
                                    className={styles.delete}
                                    onClick={() =>
                                        dispatch(requestSlideDeletion(slide.id))
                                    }
                                />
                            </div>
                        </li>
                    );
                })}
            </ol>

            {pendingSlide && (
                <ConfirmDeleteDialog
                    slideName={pendingSlide.name}
                    onConfirm={() => dispatch(confirmSlideDeletion())}
                    onCancel={() => dispatch(cancelSlideDeletion())}
                />
            )}
        </div>
    );
}

export { SlideList };
