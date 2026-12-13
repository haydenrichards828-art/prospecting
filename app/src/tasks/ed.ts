// Who saves an edit: a running workflow saves through the store; a template being edited on the same screen keeps its
// changes in the page until Save (Hayden, 13 Dec: templates are edited on the same line with dots).
import { createContext, useContext } from 'react';
import { setSteps } from './store';
import type { Flow, Step } from './logic';
export type Ed = { tpl: boolean; save: (f: Flow, steps: Step[], name?: string) => void };
export const EdCtx = createContext<Ed>({ tpl: false, save: (f, steps, name) => { setSteps(f, steps, name); } });
export const useEd = () => useContext(EdCtx);
