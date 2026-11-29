import React, { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AgencyProvider } from '@/store/AgencyContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { EmployeesPage } from '@/pages/EmployeesPage';
import { ClientsPage } from '@/pages/ClientsPage';
import { ClientDetailPage } from '@/pages/ClientDetailPage';
import { CreativePage } from '@/pages/CreativePage';
import { ContentPage } from '@/pages/ContentPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { WebsitesPage } from '@/pages/WebsitesPage';
import { AssetsPage } from '@/pages/AssetsPage';
import { MeetingsPage } from '@/pages/MeetingsPage';
import { SubscriptionsPage } from '@/pages/SubscriptionsPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ApprovalsPage } from '@/pages/ApprovalsPage';
import { AutomationsPage } from '@/pages/AutomationsPage';
import { TimeTrackingPage } from '@/pages/TimeTrackingPage';
import { TeamAvailabilityPage } from '@/pages/TeamAvailabilityPage';
import { ClientPortalPage } from '@/pages/ClientPortalPage';
import { TimelinePage } from '@/pages/TimelinePage';
import { CredentialsPage } from '@/pages/CredentialsPage';
import { GuidePage } from '@/pages/GuidePage';
import { LoginPage } from '@/pages/LoginPage';

const AUTH_SESSION_KEY = 'fastdash_auth_session_v1';
const REQUIRE_LOGIN = false; // Toggle to true when ready to re-enable Login screen

export const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (!REQUIRE_LOGIN) return true;
    try {
      return localStorage.getItem(AUTH_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleLoginSuccess = () => {
    try {
      localStorage.setItem(AUTH_SESSION_KEY, '1');
    } catch {
      // ignore
    }
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // ignore
    }
    setIsAuthenticated(false);
  };

  return (
    <AgencyProvider>
      <BrowserRouter>
        <Routes>
          {/* Standalone Client-Facing Portal (No Internal Login Required) */}
          <Route path="/portal/:clientId" element={<ClientPortalPage />} />

          {/* Internal Agency OS Shell (Protected by Login Gate) */}
          <Route
            path="*"
            element={
              !REQUIRE_LOGIN || isAuthenticated ? (
                <AppLayout onLogout={REQUIRE_LOGIN ? handleLogout : undefined}>
                  <Routes>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/employees" element={<EmployeesPage />} />
                    <Route path="/clients" element={<ClientsPage />} />
                    <Route path="/clients/:id" element={<ClientDetailPage />} />
                    <Route path="/creative" element={<CreativePage />} />
                    <Route path="/timeline" element={<TimelinePage />} />
                    <Route path="/timeline/:clientId" element={<TimelinePage />} />
                    <Route path="/content" element={<ContentPage />} />
                    <Route path="/content/:websiteId" element={<ContentPage />} />
                    <Route path="/projects" element={<ProjectsPage />} />
                    <Route path="/websites" element={<WebsitesPage />} />
                    <Route path="/assets" element={<AssetsPage />} />
                    <Route path="/meetings" element={<MeetingsPage />} />
                    <Route path="/subscriptions" element={<SubscriptionsPage />} />
                    <Route path="/credentials" element={<CredentialsPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/guide" element={<GuidePage />} />
                    <Route path="/approvals" element={<ApprovalsPage />} />
                    <Route path="/automations" element={<AutomationsPage />} />
                    <Route path="/time-tracking" element={<TimeTrackingPage />} />
                    <Route path="/availability" element={<TeamAvailabilityPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </AppLayout>
              ) : (
                <LoginPage onLoginSuccess={handleLoginSuccess} />
              )
            }
          />
        </Routes>
      </BrowserRouter>
    </AgencyProvider>
  );
};

export default App;
