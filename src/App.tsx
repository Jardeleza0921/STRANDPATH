import React from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { routerMode } from './lib/mode';
import { ThemeProvider } from './contexts/ThemeContext';
import { RequireAuth } from './components/RequireAuth';
import { SiteLayout } from './components/site/SiteLayout';
import { AppShell } from './components/app/AppShell';
import { AdminShell } from './components/admin/AdminShell';
import { Landing } from './pages/Landing';
import { HowItWorks } from './pages/HowItWorks';
import { ExploreStrands } from './pages/ExploreStrands';
import { About } from './pages/About';
import { StrandDetailPage } from './pages/StrandDetailPage';
import { Careers } from './pages/Careers';
import { Curriculum } from './pages/Curriculum';
import { Methodology } from './pages/Methodology';
import { WhatIsStrandPath } from './pages/site/WhatIsStrandPath';
import { WhyReflection } from './pages/site/WhyReflection';
import { Philosophy } from './pages/site/Philosophy';
import { GetStarted } from './pages/site/GetStarted';
import { Cover } from './pages/Cover';
import { DesignSystem } from './pages/DesignSystem';
import { MobileApp } from './pages/MobileApp';
import { MobileGallery } from './pages/MobileGallery';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { ForgotPassword } from './pages/auth/ForgotPassword';
import { ResetPassword } from './pages/auth/ResetPassword';
import { VerifyEmail } from './pages/auth/VerifyEmail';
import { ChangePassword } from './pages/auth/ChangePassword';

import { Dashboard } from './pages/app/Dashboard';
import { AssessmentIntro } from './pages/app/AssessmentIntro';
import { Assessment } from './pages/app/Assessment';
import { AssessmentReview } from './pages/app/AssessmentReview';
import { AssessmentReviewIndex } from './pages/app/AssessmentReviewIndex';
import { LearningGuide } from './pages/app/LearningGuide';
import { Results } from './pages/app/Results';
import { History } from './pages/app/History';
import { Compare } from './pages/app/Compare';
import { StrandExplorer } from './pages/app/StrandExplorer';
import { StrandDetail } from './pages/app/StrandDetail';
import { CompareStrands } from './pages/app/CompareStrands';
import { Pathways } from './pages/app/Pathways';
import { Program } from './pages/app/Program';
import { Activities } from './pages/app/Activities';
import { ActivityPage } from './pages/app/ActivityPage';
import { Progress } from './pages/app/Progress';
import { Development } from './pages/app/Development';
import { PostAssessment } from './pages/app/PostAssessment';
import { Support } from './pages/app/Support';
import { Profile } from './pages/app/Profile';
import { Settings } from './pages/app/Settings';
import { AcademicGrowth } from './pages/app/AcademicGrowth';
import { Achievements } from './pages/app/Achievements';
import { Certificates } from './pages/app/Certificates';
import { Feedback } from './pages/app/Feedback';
import { Notifications } from './pages/app/Notifications';
import { Announcements } from './pages/app/Announcements';
import { GuidanceAgent } from './pages/app/GuidanceAgent';
import { CareerExplorer } from './pages/app/CareerExplorer';
import { CurriculumExplorer } from './pages/app/CurriculumExplorer';
import { VerifyCertificate } from './pages/site/VerifyCertificate';

import { AdminOverview } from './pages/admin/AdminOverview';
import { AdminSchools } from './pages/admin/AdminSchools';
import { AdminFeedback } from './pages/admin/AdminFeedback';
import { AdminQuestionnaire } from './pages/admin/AdminQuestionnaire';
import { AdminStrands } from './pages/admin/AdminStrands';
import { AdminActivities } from './pages/admin/AdminActivities';
import { AdminTickets } from './pages/admin/AdminTickets';
import { AdminAnalytics } from './pages/admin/AdminAnalytics';
import { AdminSettings } from './pages/admin/AdminSettings';
import { AdminLogs } from './pages/admin/AdminLogs';
import { AdminKnowledge } from './pages/admin/AdminKnowledge';
import { AdminAnnouncements } from './pages/admin/AdminAnnouncements';

const Router = routerMode === 'hash' ? HashRouter : BrowserRouter;

export function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <Router>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route path="/" element={<Landing />} />
              <Route path="/what-is-strandpath" element={<WhatIsStrandPath />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/why-reflection" element={<WhyReflection />} />
              <Route path="/philosophy" element={<Philosophy />} />
              <Route path="/get-started" element={<GetStarted />} />
              <Route path="/strands" element={<ExploreStrands />} />
              <Route path="/strands/:slug" element={<StrandDetailPage />} />
              <Route path="/careers" element={<Careers />} />
              <Route path="/curriculum" element={<Curriculum />} />
              <Route path="/methodology" element={<Methodology />} />
              <Route path="/about" element={<About />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/cover" element={<Cover />} />
              <Route path="/design-system" element={<DesignSystem />} />
              <Route path="/mobile" element={<MobileApp />} />
              <Route path="/mobile/all" element={<MobileGallery />} />
              <Route path="/verify/:code" element={<VerifyCertificate />} />
            </Route>

            <Route
              path="/change-password"
              element={
                <RequireAuth>
                  <ChangePassword />
                </RequireAuth>
              }
            />

            <Route
              path="/app"
              element={
                <RequireAuth roles={['student']}>
                  <AppShell />
                </RequireAuth>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="assessment" element={<AssessmentIntro />} />
              <Route path="assessment/:id/q/:index" element={<Assessment />} />
              <Route path="assessment/review" element={<AssessmentReviewIndex />} />
              <Route path="assessment/:id/review" element={<AssessmentReview />} />
              <Route path="results" element={<Results />} />
              <Route path="results/:id" element={<Results />} />
              <Route path="history" element={<History />} />
              <Route path="compare" element={<Compare />} />
              <Route path="strands" element={<StrandExplorer />} />
              <Route path="strands/compare" element={<CompareStrands />} />
              <Route path="strands/:slug" element={<StrandDetail />} />
              <Route path="pathways" element={<Pathways />} />
              <Route path="guidance" element={<GuidanceAgent />} />
              <Route path="careers" element={<CareerExplorer />} />
              <Route path="curriculum" element={<CurriculumExplorer />} />
              <Route path="development" element={<Development />} />
              <Route path="program" element={<Program />} />
              <Route path="program/activities/:id" element={<ActivityPage />} />
              <Route path="activities" element={<Activities />} />
              <Route path="learning-guide" element={<LearningGuide />} />
              <Route path="progress" element={<Progress />} />
              <Route path="post-assessment" element={<PostAssessment />} />
              <Route path="announcements" element={<Announcements />} />
              {/* One unified guidance assistant. Old links still land on it. */}
              <Route path="assistance" element={<Navigate to="/app/guidance" replace />} />
              <Route path="coach" element={<Navigate to="/app/guidance" replace />} />
              <Route path="support" element={<Support />} />
              <Route path="support/requests" element={<Support />} />
              <Route path="profile" element={<Profile />} />
              <Route path="settings" element={<Settings />} />
              <Route path="academics" element={<AcademicGrowth />} />
              <Route path="achievements" element={<Achievements />} />
              <Route path="certificates" element={<Certificates />} />
              <Route path="feedback" element={<Feedback />} />
              <Route path="notifications" element={<Notifications />} />
            </Route>

            {<Route
              path="/admin"
              element={
                <RequireAuth roles={['admin']}>
                  <AdminShell />
                </RequireAuth>
              }
            >
              <Route index element={<AdminOverview />} />
              <Route path="schools" element={<AdminSchools />} />
              <Route path="questionnaire" element={<AdminQuestionnaire />} />
              <Route path="strands" element={<AdminStrands />} />
              <Route path="activities" element={<AdminActivities />} />
              <Route path="tickets" element={<AdminTickets />} />
              <Route path="feedback" element={<AdminFeedback />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="logs" element={<AdminLogs />} />
              <Route path="knowledge" element={<AdminKnowledge />} />
              <Route path="announcements" element={<AdminAnnouncements />} />
              <Route path="notifications" element={<Notifications audience="admin" />} />
            </Route>}

            <Route path="/landing" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </ThemeProvider>
    </AuthProvider>
  );
}
