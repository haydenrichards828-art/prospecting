import './base.css';
import { createRoot } from 'react-dom/client';
import App from './App';
import { applyTheme, PRESETS } from './theme';
applyTheme(PRESETS.cool);
createRoot(document.getElementById('root')!).render(<App />);
