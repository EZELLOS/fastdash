import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AgencyProvider, useAgency } from '@/store/AgencyContext';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { EmployeesPage } from '@/pages/EmployeesPage';
import { ClientsPage } from '@/pages/ClientsPage';
import { ClientDetailPage } from '@/pages/ClientDetailPage';
import { CreativePage } from '@/pages/CreativePage';
import { ContentPage } from '@/pages/ContentPage';
import { KeywordsPage } from '@/pages/KeywordsPage';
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
import { CustomPageView } from '@/pages/CustomPageView';
import { PageBuilderEditor } from '@/pages/PageBuilderEditor';

const AUTH_SESSION_KEY = 'fastdash_auth_session_v1';
const DEFAULT_REQUIRE_LOGIN = false; // Can be toggled live from Settings -> ควบคุมเว็บด้วยตัวเอง

const AppShell: React.FC = () => {
  const { db } = useAgency();
  const requireLogin = db.settings.siteControl?.requireLogin ?? DEFAULT_REQUIRE_LOGIN;

  const [authChecking, setAuthChecking] = useState<boolean>(
    () => isSupabaseConfigured && Boolean(supabase)
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (isSupabaseConfigured) return false;
    try {
      return localStorage.getItem(AUTH_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Restore & keep Supabase Auth session persistent across reloads
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setIsAuthenticated(Boolean(data.session));
      setAuthChecking(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setIsAuthenticated(Boolean(session));
      setAuthChecking(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleLoginSuccess = () => {
    if (!isSupabaseConfigured) {
      try {
        localStorage.setItem(AUTH_SESSION_KEY, '1');
      } catch {
        // ignore
      }
    }
    setIsAuthenticated(true);
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    try {
      localStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // ignore
    }
    setIsAuthenticated(false);
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Standalone Client-Facing Portal (No Internal Login Required) */}
        <Route path="/portal/:clientId" element={<ClientPortalPage />} />
        {/* Direct Login Route (Always accessible even when login gate is off) */}
        <Route
          path="/login"
          element={
            isAuthenticated ? <Navigate to="/" replace /> : <LoginPage onLoginSuccess={handleLoginSuccess} />
          }
        />

        {/* Full-Screen Elementor Pro Visual Page Builder */}
        <Route
          path="/builder/:pageId"
          element={
            requireLogin && authChecking ? (
              <div className="min-h-screen bg-ambient-mesh flex items-center justify-center">
                <div className="liquid-glass-card rounded-2xl px-6 py-4 text-[13px] font-semibold text-[#402D7F]">
                  กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...
                </div>
              </div>
            ) : !requireLogin || isAuthenticated ? (
              <PageBuilderEditor />
            ) : (
              <LoginPage onLoginSuccess={handleLoginSuccess} />
            )
          }
        />

        {/* Internal Agency OS Shell (Protected by Persistent Supabase Auth Gate when enabled) */}
        <Route
          path="*"
          element={
            requireLogin && authChecking ? (
              <div className="min-h-screen bg-ambient-mesh flex items-center justify-center">
                <div className="liquid-glass-card rounded-2xl px-6 py-4 text-[13px] font-semibold text-[#402D7F]">
                  กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...
                </div>
              </div>
            ) : !requireLogin || isAuthenticated ? (
              <AppLayout onLogout={requireLogin || isAuthenticated ? handleLogout : undefined}>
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
                  <Route path="/keywords" element={<KeywordsPage />} />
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
                  <Route path="/p/:slug" element={<CustomPageView />} />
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
  );
};

export const App: React.FC = () => (
  <AgencyProvider>
    <AppShell />
  </AgencyProvider>
);

export default App;
