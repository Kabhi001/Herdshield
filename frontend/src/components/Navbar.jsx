import React from 'react';
import { 
  ShieldCheck, Activity, Users, ClipboardCheck, 
  AlertTriangle, Stethoscope, User, ShieldAlert 
} from 'lucide-react';

export default function Navbar({ 
  activeTab, 
  setActiveTab, 
  healthInfo, 
  referredCount = 0,
  userRole = 'caretaker',
  onToggleRole
}) {
  const isVet = userRole === 'veterinarian';

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white shadow-md shadow-emerald-200">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-xl tracking-tight text-slate-900">HerdShield</span>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  Prototype
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">Smart Livestock Health Passport & LSD Screening</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex items-center space-x-1 sm:space-x-2">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-50 text-emerald-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => setActiveTab('screening')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'screening'
                  ? 'bg-emerald-50 text-emerald-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>AI Screening</span>
            </button>

            <button
              onClick={() => setActiveTab('animals')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'animals'
                  ? 'bg-emerald-50 text-emerald-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Cattle Passports</span>
            </button>

            <button
              onClick={() => setActiveTab('reviews')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors relative ${
                activeTab === 'reviews'
                  ? 'bg-emerald-50 text-emerald-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Stethoscope className="w-4 h-4" />
              <span>Vet Triage</span>
              {referredCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs font-bold rounded-full bg-amber-500 text-white animate-pulse">
                  {referredCount}
                </span>
              )}
            </button>
          </nav>

          {/* Right Controls: Role Switcher & Model Status */}
          <div className="hidden md:flex items-center space-x-3">
            
            {/* Role Switcher Pill */}
            <div 
              onClick={onToggleRole}
              className={`flex items-center space-x-2 px-3 py-1 rounded-full cursor-pointer border transition-all text-xs select-none ${
                isVet 
                  ? 'bg-teal-50 border-teal-300 text-teal-800 font-bold shadow-xs' 
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium'
              }`}
              title="Click to switch between Caretaker and Licensed Veterinarian roles"
            >
              {isVet ? (
                <>
                  <Stethoscope className="w-3.5 h-3.5 text-teal-600" />
                  <span>Role: Veterinarian (Dr. Nair)</span>
                </>
              ) : (
                <>
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  <span>Role: Farm Caretaker</span>
                </>
              )}
            </div>

            {/* AI Model Status Badge */}
            {healthInfo ? (
              healthInfo.model_ready ? (
                <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span>MobileNetV2: Active</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium" title="Train a model using training/ pipeline to activate AI screening">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>AI: Offline</span>
                </div>
              )
            ) : (
              <div className="text-xs text-slate-400">Connecting...</div>
            )}
          </div>

        </div>
      </div>
    </header>
  );
}
