import React from 'react';
import { createRoot } from 'react-dom/client';
import StudyApp from './StudyApp';
import FutureGarden from './FutureGarden';
import { enableTraditionalChineseUI } from './traditional-ui';

const root = createRoot(document.getElementById('root')!);
root.render(<><StudyApp /><FutureGarden /></>);

requestAnimationFrame(() => enableTraditionalChineseUI());

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister()));
}
