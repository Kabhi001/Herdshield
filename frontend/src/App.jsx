import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import ScreeningPage from './pages/ScreeningPage';
import AnimalsPage from './pages/AnimalsPage';
import VetReviewPage from './pages/VetReviewPage';
import AnimalPassport from './components/AnimalPassport';
import { api } from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [healthInfo, setHealthInfo] = useState(null);
  const [referredCount, setReferredCount] = useState(0);
  const [userRole, setUserRole] = useState('caretaker'); // 'caretaker' | 'veterinarian'
  
  // Selected Animal for Passport Modal
  const [passportAnimal, setPassportAnimal] = useState(null);
  
  // Preselected Animal when navigating to Screening Page
  const [screeningTargetAnimal, setScreeningTargetAnimal] = useState(null);

  useEffect(() => {
    refreshHealth();
    loadReferredCount();
    checkUrlForPassport();
    
    // Refresh health and review queue count every 30 seconds
    const interval = setInterval(() => {
      refreshHealth();
      loadReferredCount();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const checkUrlForPassport = async () => {
    const params = new URLSearchParams(window.location.search);
    const tag = params.get('passport');
    if (tag) {
      try {
        const animal = await api.getAnimal(tag);
        if (animal) setPassportAnimal(animal);
      } catch (e) {
        console.warn('Could not auto-open passport from URL tag:', tag);
      }
    }
  };

  const toggleUserRole = () => {
    setUserRole(prev => prev === 'caretaker' ? 'veterinarian' : 'caretaker');
  };

  const refreshHealth = async () => {
    try {
      const data = await api.getHealth();
      setHealthInfo(data);
    } catch (err) {
      console.warn('Backend currently unreachable:', err.message);
      setHealthInfo({
        status: 'disconnected',
        database_connected: false,
        model_ready: false,
        model_path: 'models/mobilenetv2_lsd.keras',
        thresholds: { threshold_lsd: 0.70, threshold_normal: 0.30, uncertainty_band: '(0.30 - 0.70)' },
        disclaimer: 'HerdShield AI decision support. Does not replace a registered veterinarian.'
      });
    }
  };

  const loadReferredCount = async () => {
    try {
      const referred = await api.getReferredCases(false);
      setReferredCount(referred.length);
    } catch (err) {
      // Ignore initial load failure
    }
  };

  const handleOpenPassport = (animal) => {
    setPassportAnimal(animal);
  };

  const handleScreenAnimal = (animal) => {
    setScreeningTargetAnimal(animal);
    if (passportAnimal) setPassportAnimal(null);
    setActiveTab('screening');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        healthInfo={healthInfo}
        referredCount={referredCount}
        userRole={userRole}
        onToggleRole={toggleUserRole}
      />

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'dashboard' && (
          <Dashboard
            healthInfo={healthInfo}
            onRefreshHealth={refreshHealth}
            onNavigate={setActiveTab}
            onSelectAnimalForPassport={handleOpenPassport}
          />
        )}

        {activeTab === 'screening' && (
          <ScreeningPage
            healthInfo={healthInfo}
            onRefreshHealth={refreshHealth}
            onNavigate={setActiveTab}
            preselectedAnimal={screeningTargetAnimal}
            onOpenPassport={handleOpenPassport}
          />
        )}

        {activeTab === 'animals' && (
          <AnimalsPage
            onSelectAnimalForPassport={handleOpenPassport}
            onScreenAnimal={handleScreenAnimal}
          />
        )}

        {activeTab === 'reviews' && (
          <VetReviewPage
            onOpenPassport={handleOpenPassport}
            userRole={userRole}
            onToggleRole={toggleUserRole}
          />
        )}
      </main>

      {/* Interactive Animal Passport Modal */}
      {passportAnimal && (
        <AnimalPassport
          animal={passportAnimal}
          onClose={() => setPassportAnimal(null)}
          onScreenAnimal={handleScreenAnimal}
        />
      )}

      {/* Application Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p className="font-semibold text-slate-700">
            HerdShield: Smart Livestock Health Passport & Lumpy Skin Disease (LSD) Screening System
          </p>
          <p className="text-[11px] text-slate-400">
            Student Project Prototype • MobileNetV2 Transfer Learning • Grad-CAM Visual Explainability • FastAPI & MySQL
          </p>
          <p className="text-[11px] text-slate-400 max-w-2xl mx-auto italic">
            Notice: All AI outputs are intended solely for triage and research support. This system does not replace laboratory diagnostics or clinical judgement by a veterinary professional.
          </p>
        </div>
      </footer>

    </div>
  );
}

