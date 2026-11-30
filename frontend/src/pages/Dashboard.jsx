import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { 
  ShieldCheck, AlertTriangle, Users, Stethoscope, 
  Activity, ArrowRight, PlusCircle, CheckCircle2, Clock 
} from 'lucide-react';
import StatusBanner from '../components/StatusBanner';
import OutbreakMap from '../components/OutbreakMap';

export default function Dashboard({ 
  healthInfo, 
  onRefreshHealth, 
  onNavigate, 
  onSelectAnimalForPassport 
}) {
  const [animals, setAnimals] = useState([]);
  const [screenings, setScreenings] = useState([]);
  const [referredCases, setReferredCases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [animalsData, screeningsData, referredData] = await Promise.all([
        api.getAnimals(),
        api.getScreenings('', 10),
        api.getReferredCases(false),
      ]);
      setAnimals(animalsData);
      setScreenings(screeningsData);
      setReferredCases(referredData);
    } catch (err) {
      console.error('Error loading dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  // Metrics calculations
  const totalAnimals = animals.length;
  const healthyCount = animals.filter(a => a.health_status === 'Healthy').length;
  const observationCount = animals.filter(a => a.health_status === 'Under Observation').length;
  const quarantinedCount = animals.filter(a => a.health_status === 'Quarantined').length;
  const lsdSuspectedScreenings = screenings.filter(s => s.screening_decision === 'LSD Suspected').length;

  return (
    <div className="space-y-6">
      
      {/* Welcome & Overview Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Livestock Health & Screening Dashboard</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time biometric surveillance, MobileNetV2 AI screening, and digital cattle passports.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onNavigate('screening')}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-md shadow-emerald-200 transition-all flex items-center space-x-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Screen Cow Lesion</span>
          </button>
          <button
            onClick={() => onNavigate('animals')}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-xs transition-colors flex items-center space-x-2"
          >
            <PlusCircle className="w-4 h-4 text-emerald-600" />
            <span>Register Cattle</span>
          </button>
        </div>
      </div>

      {/* Mandatory Disclaimer & Model Readiness Banner */}
      <StatusBanner healthInfo={healthInfo} onRefresh={onRefreshHealth} />

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* Metric 1: Total Registered */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-medium text-slate-400 block">Total Cattle</span>
            <span className="text-2xl font-black text-slate-900">{totalAnimals}</span>
            <span className="text-[11px] text-emerald-600 font-medium block">All Passports Active</span>
          </div>
        </div>

        {/* Metric 2: Healthy */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-medium text-slate-400 block">Healthy Herd</span>
            <span className="text-2xl font-black text-teal-800">{healthyCount}</span>
            <span className="text-[11px] text-slate-500 font-medium block">
              {totalAnimals > 0 ? `${Math.round((healthyCount / totalAnimals) * 100)}% of herd` : '0%'}
            </span>
          </div>
        </div>

        {/* Metric 3: Under Observation */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-medium text-slate-400 block">Under Observation</span>
            <span className="text-2xl font-black text-amber-800">{observationCount + quarantinedCount}</span>
            <span className="text-[11px] text-amber-600 font-medium block">
              {quarantinedCount > 0 ? `${quarantinedCount} in quarantine` : 'Monitoring closely'}
            </span>
          </div>
        </div>

        {/* Metric 4: Pending Vet Referrals */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-3.5 cursor-pointer hover:border-amber-300 transition-all" onClick={() => onNavigate('reviews')}>
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center flex-shrink-0">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-medium text-slate-400 block">Vet Review Queue</span>
            <span className="text-2xl font-black text-rose-700">{referredCases.length}</span>
            <span className="text-[11px] text-rose-600 font-semibold block flex items-center">
              Requires Inspection →
            </span>
          </div>
        </div>

      </div>

      {/* Epidemiological Outbreak Surveillance Map */}
      <OutbreakMap animals={animals} screenings={screenings} />

      {/* Main Content Layout: Screenings Feed & Triage Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (2 Cols): Recent Screenings Feed */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Activity className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-sm text-slate-900">Recent AI Screening Activity</h3>
            </div>
            <button
              onClick={() => onNavigate('screening')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center space-x-1"
            >
              <span>View Screening Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-400 text-xs">Loading activity feed...</div>
          ) : screenings.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-slate-500 text-xs space-y-2">
              <p>No screenings logged yet in the database.</p>
              <button
                onClick={() => onNavigate('screening')}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium"
              >
                Perform First Screening
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {screenings.map((s) => (
                <div key={s.id} className="py-3 flex items-center justify-between hover:bg-slate-50/60 px-2 rounded-xl transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-900 border border-slate-200 flex-shrink-0">
                      <img
                        src={s.original_image_url}
                        alt="Lesion"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-xs text-slate-900">{s.animal_name}</span>
                        <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                          {s.animal_tag}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 flex items-center space-x-1 mt-0.5">
                        <Clock className="w-3 h-3 inline mr-1" />
                        {new Date(s.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 text-right">
                    <div>
                      {s.screening_decision === 'LSD Suspected' ? (
                        <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-rose-100 text-rose-800">
                          LSD Suspected
                        </span>
                      ) : s.screening_decision === 'Normal' ? (
                        <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800">
                          Normal
                        </span>
                      ) : s.screening_decision === 'Referred to Veterinarian' ? (
                        <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-800">
                          Referred to Vet
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                          {s.screening_decision}
                        </span>
                      )}
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        {s.raw_score !== null ? `Score: ${s.raw_score.toFixed(3)}` : 'Model Offline'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Triage Protocol & Direct Links */}
        <div className="space-y-4">
          
          {/* Tri-Tier Protocol Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Safety Triage Policy</span>
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              HerdShield routes cases using 3 validated thresholds to avoid false negative risks in animal epidemiology:
            </p>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100">
                <div className="flex items-center justify-between font-bold text-emerald-900">
                  <span>Score ≤ 0.30</span>
                  <span>Normal</span>
                </div>
                <p className="text-[11px] text-emerald-700 mt-0.5">Routine herd monitoring; no quarantine needed.</p>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-100">
                <div className="flex items-center justify-between font-bold text-amber-900">
                  <span>0.30 &lt; Score &lt; 0.70</span>
                  <span>Veterinary Referral</span>
                </div>
                <p className="text-[11px] text-amber-800 mt-0.5">Ambiguous or early lesion; routed to vet triage queue.</p>
              </div>

              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-100">
                <div className="flex items-center justify-between font-bold text-rose-900">
                  <span>Score ≥ 0.70</span>
                  <span>LSD Suspected</span>
                </div>
                <p className="text-[11px] text-rose-800 mt-0.5">Immediate stall isolation & vector protection alert.</p>
              </div>
            </div>
          </div>

          {/* Quick Cattle Directory Snippet */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Registered Herd</h3>
              <button
                onClick={() => onNavigate('animals')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                All ({animals.length}) →
              </button>
            </div>
            <div className="space-y-2">
              {animals.slice(0, 4).map(a => (
                <div
                  key={a.id}
                  onClick={() => onSelectAnimalForPassport(a)}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 cursor-pointer border border-slate-100 transition-colors text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-800">{a.name}</span>
                    <span className="text-[11px] text-slate-400 block">{a.tag_id} • {a.breed}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    a.health_status === 'Healthy' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {a.health_status}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}

