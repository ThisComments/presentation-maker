import { useAppSelector } from '../../store/hooks.js';
import { selectIsPreviewMode } from '../../store/selectors.js';
import { useEditorKeyboard } from '../../hooks/useEditorKeyboard.js';
import { Toolbar } from '../toolbar/Toolbar.js';
import { ActionBar } from '../actionBar/ActionBar.js';
import { SlideList } from '../slideList/SlideList.js';
import { Workspace } from '../workspace/Workspace.js';
import { PreviewOverlay } from '../previewOverlay/PreviewOverlay.js';
import styles from './App.module.css';

function App()
{
    useEditorKeyboard();

    const isPreviewMode = useAppSelector(selectIsPreviewMode);

    if (isPreviewMode)
    {
        return <PreviewOverlay />;
    }

    return (
        <div className={styles.app}>
            <Toolbar />
            <ActionBar />
            <div className={styles.main}>
                <SlideList />
                <Workspace />
            </div>
        </div>
    );
}

export { App };
