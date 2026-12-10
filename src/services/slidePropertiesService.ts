import type { Slide } from '../types/slide.js';
import type { Point, Size, TextStyle } from '../types/objects.js';
import { SLIDE_WIDTH, SLIDE_HEIGHT } from '../constants.js';
import {
    isImageFile,
    readFileAsDataUrl,
    loadImageSize,
    fitSize,
} from '../utils/image.js';

const NEW_TEXT = 'Новый текст';
const NEW_TEXT_SIZE: Size = { width: 300, height: 50 };
const NEW_TEXT_STYLE: TextStyle = {
    fontFamily: 'Arial',
    fontSize: 24,
    color: '#000000',
};
const DEFAULT_IMAGE_SIZE: Size = { width: 300, height: 200 };

function getNewObjectPosition(slide: Slide): Point
{
    const offset = (slide.objects.length % 8) * 24;

    return { x: 50 + offset, y: 50 + offset };
}

function getCenteredPosition(size: Size): Point
{
    return {
        x: Math.round((SLIDE_WIDTH - size.width) / 2),
        y: Math.round((SLIDE_HEIGHT - size.height) / 2),
    };
}

function createTextObjectParams(slide: Slide): {
    slideId: string;
    objectId: string;
    position: Point;
    size: Size;
    text: string;
    textStyle: TextStyle;
}
{
    return {
        slideId: slide.id,
        objectId: crypto.randomUUID(),
        position: getNewObjectPosition(slide),
        size: NEW_TEXT_SIZE,
        text: NEW_TEXT,
        textStyle: NEW_TEXT_STYLE,
    };
}

async function readImageFile(file: File): Promise<string>
{
    if (!isImageFile(file))
    {
        throw new Error('Выберите файл изображения');
    }

    try
    {
        return await readFileAsDataUrl(file);
    }
    catch
    {
        throw new Error('Не удалось прочитать файл');
    }
}

async function createImageObjectParams(
    slide: Slide,
    file: File
): Promise<{
    slideId: string;
    objectId: string;
    position: Point;
    size: Size;
    src: string;
}>
{
    const src = await readImageFile(file);

    let size: Size;

    try
    {
        size = fitSize(await loadImageSize(src), DEFAULT_IMAGE_SIZE);
    }
    catch
    {
        throw new Error('Не удалось открыть изображение');
    }

    return {
        slideId: slide.id,
        objectId: crypto.randomUUID(),
        position: getCenteredPosition(size),
        size,
        src,
    };
}

export {
    createTextObjectParams,
    createImageObjectParams,
    readImageFile,
};
