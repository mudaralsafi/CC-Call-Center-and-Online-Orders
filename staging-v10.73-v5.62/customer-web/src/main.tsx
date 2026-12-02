import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/modernist-tokens.css';
import './styles/handoff-tokens.css';
import './styles/app.css';
import './styles/menu-style.css';
import './styles/storefront.css';
import './screens/order-detail.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<App />);
