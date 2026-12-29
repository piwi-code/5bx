import React from 'react';
import ReactDOM from 'react-dom/client';
import { RepositoryProvider } from './data/context/RepositoryContext';
import { DialogProvider } from './ui/components/DialogProvider';
import { App } from './ui/App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RepositoryProvider>
      <DialogProvider>
        <App />
      </DialogProvider>
    </RepositoryProvider>
  </React.StrictMode>
);
