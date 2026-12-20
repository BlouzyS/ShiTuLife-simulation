import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/global.css';

const root = document.getElementById('root');
if (!root) throw new Error('找不到应用挂载点 #root');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
