import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';

// Pages
import { HomePage } from './pages/HomePage';
import { InteriorDesignPage } from './pages/InteriorDesignPage';
import { ExteriorDesignPage } from './pages/ExteriorDesignPage';
import { FurnitureRemovalPage } from './pages/FurnitureRemovalPage';
import { VirtualStagingPage } from './pages/VirtualStagingPage';
import { SketchToRenderPage } from './pages/SketchToRenderPage';
import { ImageEnhancePage } from './pages/ImageEnhancePage';
import { Model3DPage } from './pages/Model3DPage';
import { FloorPlanPage } from './pages/FloorPlanPage';
import { PricingPage } from './pages/PricingPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { MyHomePage } from './pages/MyHomePage';
import { MyHomeStudioPage } from './pages/MyHomeStudioPage';

// Scroll to top on navigation
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

// Open Route Access (No Login Wall)
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-[#FBF3E8] dark:bg-[#140A0C] text-[#241A15] dark:text-[#F6EFE0] transition-colors">
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Marketing & Home */}
              <Route path="/" element={<HomePage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />

              {/* Seamless Direct Access - Auto Redirect from Auth routes */}
              <Route path="/login" element={<Navigate to="/my-home" replace />} />
              <Route path="/register" element={<Navigate to="/my-home" replace />} />

              {/* AI Design Suite */}
              <Route path="/tools/interior-ai" element={<InteriorDesignPage />} />
              <Route path="/tools/exterior-ai" element={<ExteriorDesignPage />} />
              <Route path="/tools/remove-furniture" element={<FurnitureRemovalPage />} />
              <Route path="/tools/virtual-staging" element={<VirtualStagingPage />} />
              <Route path="/tools/sketch-to-render" element={<SketchToRenderPage />} />
              <Route path="/tools/enhance" element={<ImageEnhancePage />} />
              <Route path="/tools/3d-gen" element={<Model3DPage />} />
              <Route path="/tools/floor-plan" element={<FloorPlanPage />} />

              {/* User Dashboard */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />

              {/* My Home AI-Powered 3D Studio */}
              <Route path="/my-home" element={<MyHomePage />} />
              <Route path="/my-home/studio/:id" element={<MyHomeStudioPage />} />

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
