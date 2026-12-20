import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installAndroidBridge } from './platform/androidBridge.ts';

// Capacitor shell (Android): optional `/api` server rewrite + hardware back.
installAndroidBridge();

createRoot(document.getElementById('root')!).render(<App />);
