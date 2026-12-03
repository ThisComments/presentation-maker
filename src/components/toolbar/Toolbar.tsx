import type { Presentation } from '../../types/presentation.js';
import { updatePresentationName } from '../../functions/presentation.js';
import { dispatch, setPreviewMode } from '../../editor.js';
import { usePdfExport } from '../../hooks/usePdfExport.js';
import { TextInput } from '../ui/textInput/TextInput.js';
import { Button } from '../ui/button/Button.js';
import styles from './Toolbar.module.css';

type ToolbarProps = {
    presentation: Presentation;
}

function Toolbar({ 
    presentation
}: ToolbarProps)
{
    const { exportToPdf, isExporting } = usePdfExport();

    return (
        <div className={styles.toolbar}>
            <TextInput
                className={styles.name}
                value={presentation.name}
                placeholder="Название презентации"
                onChange={name => dispatch(updatePresentationName, name)}
            />

            <div className={styles.actions}>
                <Button
                    text={isExporting ? 'Экспорт…' : 'Экспорт PDF'}
                    disabled={presentation.slides.length === 0 || isExporting}
                    onClick={() => exportToPdf(presentation)}
                />
                <Button
                    text="Просмотр"
                    variant="primary"
                    disabled={presentation.slides.length === 0}
                    onClick={() => setPreviewMode(true)}
                />
            </div>
        </div>
    );
}

export { Toolbar };