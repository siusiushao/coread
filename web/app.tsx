import React from 'react';
import { createRoot } from 'react-dom/client';
import StudyApp from './StudyApp';
import { enableTraditionalChineseUI } from './traditional-ui';

// The immersive garden is being rebuilt as an integrated scene. Keep the
// complete native bookshelf and every toolbar action available until the new
// scene passes pointer, keyboard, menu and low-power-device checks.
const root = createRoot(document.getElementById('root')!);
root.render(<StudyApp />);

requestAnimationFrame(() => enableTraditionalChineseUI());

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister()));
}
