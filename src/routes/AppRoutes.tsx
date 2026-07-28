import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { OverviewPage } from '../pages/OverviewPage';
import { ArchitecturePage } from '../pages/ArchitecturePage';
import { BackendDocsPage } from '../pages/BackendDocsPage';
import { FrontendDocsPage } from '../pages/FrontendDocsPage';
import { DatabaseDocsPage } from '../pages/DatabaseDocsPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { APP_ROUTES } from '../config/constants';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path={APP_ROUTES.ARCHITECTURE} element={<ArchitecturePage />} />
        <Route path={APP_ROUTES.BACKEND_DOCS} element={<BackendDocsPage />} />
        <Route path={APP_ROUTES.FRONTEND_DOCS} element={<FrontendDocsPage />} />
        <Route path={APP_ROUTES.DATABASE_DOCS} element={<DatabaseDocsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
