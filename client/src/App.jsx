import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import { LoadingState } from './components/common/StatusStates';
import HomePage from './pages/HomePage';

const SuperstarsPage = lazy(() => import('./pages/SuperstarsPage'));
const SuperstarProfilePage = lazy(() => import('./pages/SuperstarProfilePage'));
const RivalriesPage = lazy(() => import('./pages/RivalriesPage'));
const RivalryDetailsPage = lazy(() => import('./pages/RivalryDetailsPage'));
const EventsPage = lazy(() => import('./pages/EventsPage'));
const EventDetailsPage = lazy(() => import('./pages/EventDetailsPage'));
const ChampionshipsPage = lazy(() => import('./pages/ChampionshipsPage'));
const ChampionshipDetailsPage = lazy(() => import('./pages/ChampionshipDetailsPage'));
const StoriesPage = lazy(() => import('./pages/StoriesPage'));
const StoryDetailsPage = lazy(() => import('./pages/StoryDetailsPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const CopyrightDisclaimerPage = lazy(() => import('./pages/CopyrightDisclaimerPage'));
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6 lg:px-8 xl:px-10">
              <LoadingState message="Entering the RAW IS WAR arena..." />
            </div>
          }
        >
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/superstars" element={<SuperstarsPage />} />
              <Route path="/superstars/:slug" element={<SuperstarProfilePage />} />
              <Route path="/rivalries" element={<RivalriesPage />} />
              <Route path="/rivalries/:slug" element={<RivalryDetailsPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/events/:slug" element={<EventDetailsPage />} />
              <Route path="/championships" element={<ChampionshipsPage />} />
              <Route path="/championships/:slug" element={<ChampionshipDetailsPage />} />
              <Route path="/stories" element={<StoriesPage />} />
              <Route path="/stories/:slug" element={<StoryDetailsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/copyright-disclaimer" element={<CopyrightDisclaimerPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
