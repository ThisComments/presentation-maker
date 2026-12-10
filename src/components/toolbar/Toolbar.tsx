import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import { selectHasSlides, selectPresentationName } from '../../store/selectors.js';
import {
    setPreviewMode,
    updatePresentationName,
} from '../../store/slices/presentationSlice.js';
import { usePdfExport } from '../../hooks/usePdfExport.js';
import { TextInput } from '../ui/textInput/TextInput.js';
import { Button } from '../ui/button/Button.js';
import styles from './Toolbar.module.css';

function Toolbar()
{
    const dispatch = useAppDispatch();
    const name = useAppSelector(selectPresentationName);
    const hasSlides = useAppSelector(selectHasSlides);
    const { exportToPdf, isExporting } = usePdfExport();

    return (
        <div className={styles.toolbar}>
            <TextInput
                className={styles.name}
                value={name}
                placeholder="Название презентации"
                onChange={name => dispatch(updatePresentationName(name))}
            />

            <div className={styles.actions}>
                <Button
                    text={isExporting ? 'Экспорт…' : 'Экспорт PDF'}
                    disabled={!hasSlides || isExporting}
                    onClick={exportToPdf}
                />
                <Button
                    text="Просмотр"
                    variant="primary"
                    disabled={!hasSlides}
                    onClick={() => dispatch(setPreviewMode(true))}
                />
            </div>
        </div>
    );
}

export { Toolbar };
