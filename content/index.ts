import type { Chapter } from '../src/types.js';
import { chapter as plantsFood } from './plants-food.js';
import { chapter as simpleEquations } from './simple-equations.js';

// Every chapter the app ships. Add a chapter by writing its file and listing it here.
export const chapterList: Chapter[] = [plantsFood, simpleEquations];
export const chapters: Record<string, Chapter> = Object.fromEntries(chapterList.map((c) => [c.id, c]));
export const DEFAULT_CHAPTER = plantsFood.id;
