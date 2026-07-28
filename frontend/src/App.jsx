import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppProvider } from '../../src/context/AppContext';
import { AppRoutes } from '../../src/routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
