import {copyFile} from 'node:fs/promises';
await copyFile(new URL('../docs/GAME_DESIGN.md',import.meta.url),new URL('../public/GAME_DESIGN.md',import.meta.url));
