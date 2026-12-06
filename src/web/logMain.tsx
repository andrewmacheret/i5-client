import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import LogApp from './LogApp.tsx';
import './styles.css';

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <LogApp />
  </StrictMode>,
);
