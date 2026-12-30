import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import NotchApp from './notch/NotchApp.tsx';
import ArgosGlobe from './argos/ArgosGlobe.tsx';
import './index.css';

// The Electron shell loads "#/notch" in the transparent notch window and "#/" for the full console.
if ((window as any).electronAPI?.glass) document.documentElement.classList.add('cypher-glass');

const applyAccent = () => document.documentElement.style.setProperty('--cy-accent', localStorage.getItem('cypher_accent') || '#ffffff');
applyAccent();
window.addEventListener('storage', (e) => { if (e.key === 'cypher_accent') applyAccent(); });

const isNotch = window.location.hash.startsWith('#/notch');
const isArgos = window.location.hash.startsWith('#/argos');
if (!isNotch) document.documentElement.classList.add('cypher-mono');

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isNotch ? <NotchApp /> : isArgos ? <ArgosGlobe /> : <App />}</StrictMode>,
);
