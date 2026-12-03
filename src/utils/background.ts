import type { CSSProperties } from 'react';
import type { Background } from '../types/slide.js';
import { DEFAULT_COLOR } from '../constants.js';

function getBackgroundStyle(
    background: Background
): CSSProperties
{
    switch (background.type)
    {
        case 'color':
            return { backgroundColor: background.color };

        case 'image':
            return {
                backgroundColor: DEFAULT_COLOR,
                backgroundImage: `url("${background.src}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
            };

        case 'gradient':
            if (background.colors.length === 0)
            {
                return { backgroundColor: DEFAULT_COLOR };
            }

            if (background.colors.length === 1)
            {
                return { backgroundColor: background.colors[0] };
            }

            return {
                backgroundColor: DEFAULT_COLOR,
                backgroundImage:
                    `linear-gradient(${background.angle}deg, ${background.colors.join(', ')})`
            };
    }
}

export { getBackgroundStyle };