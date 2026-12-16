import React from 'react';
import { createRoot } from 'react-dom/client';
import StudyApp from './StudyApp';
import RenderedConservatory from './RenderedConservatory';
import { enableTraditionalChineseUI } from './traditional-ui';

const root = createRoot(document.getElementById('root')!);
root.render(<><StudyApp/><RenderedConservatory/></>);
requestAnimationFrame(() => enableTraditionalChineseUI());
if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister()));
