import React from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2, MapPin, Wind, Bug, Info } from 'lucide-react';

export default function OutbreakMap({ animals = [], screenings = [] }) {
  // Aggregate cattle by location
  const locations = [
    { id: 'Dairy Shed 1', name: 'Dairy Shed 1', x: 20, y: 30, capacity: 25 },
    { id: 'Pasture Sector B', name: 'Pasture Sector B', x: 70, y: 25, capacity: 40 },
    { id: 'Shed 3', name: 'Shed 3 (Quarantine Wing)', x: 30, y: 75, capacity: 15 },
    { id: 'Breeding Pen 2', name: 'Breeding Pen 2', x: 80, y: 70, capacity: 10 },
    { id: 'Calf Pen A', name: 'Calf Pen A', x: 50, y: 50, capacity: 12 },
  ];

  const sectorData = locations.map(loc => {
    const cattleInSector = animals.filter(a => (a.location || '').toLowerCase().includes(loc.id.toLowerCase()));
    const quarantined = cattleInSector.filter(a => a.health_status === 'Quarantined').length;
    const observation = cattleInSector.filter(a => a.health_status === 'Under Observation').length;
    const healthy = cattleInSector.filter(a => a.health_status === 'Healthy').length;
    
    let riskLevel = 'Low';
    if (quarantined > 0) riskLevel = 'Critical';
    else if (observation > 0) riskLevel = 'Moderate';

    return {
      ...loc,
      total: cattleInSector.length,
      quarantined,
      observation,
      healthy,
      riskLevel
    };
  });

  const criticalSectors = sectorData.filter(s => s.riskLevel === 'Critical');
  const moderateSectors = sectorData.filter(s => s.riskLevel === 'Moderate');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">Farm Epidemiological Surveillance & Outbreak Map</h3>
            <p className="text-xs text-slate-500">Live infection density, spatial risk clusters, and vector containment zones</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <span className="flex items-center space-x-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
            <span className="text-slate-600 font-medium">Bio-Secure</span>
          </span>
          <span className="flex items-center space-x-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
            <span className="text-slate-600 font-medium">Monitoring</span>
          </span>
          <span className="flex items-center space-x-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping inline-block" />
            <span className="text-rose-700 font-bold">Active Outbreak</span>
          </span>
        </div>
      </div>

      {/* Outbreak Alert Banner if Active Cases Exist */}
      {criticalSectors.length > 0 ? (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-start space-x-3">
          <ShieldAlert className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold uppercase tracking-wider text-rose-800">
              Epidemiological Warning: Active Quarantine in {criticalSectors.map(s => s.name).join(', ')}
            </span>
            <p className="text-rose-800 leading-relaxed text-[11px]">
              LSD virus is mechanically transmitted by <em>Stomoxys calcitrans</em> (stable flies), mosquitoes, and ticks. 
              <strong> Insecticide spraying and vector mesh netting are urgently advised within a 500-meter radius.</strong>
            </p>
          </div>
        </div>
      ) : moderateSectors.length > 0 ? (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center space-x-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0" />
          <span>
            <strong>Precautionary Notice:</strong> Cattle under observation in {moderateSectors.map(s => s.name).join(', ')}. Restrict unnecessary cattle movement between stalls.
          </span>
        </div>
      ) : (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>All monitored barn sectors are currently healthy and bio-secure.</span>
        </div>
      )}

      {/* Visual Spatial Farm Grid */}
      <div className="relative aspect-[21/9] min-h-[220px] bg-slate-900 rounded-2xl overflow-hidden p-6 border border-slate-800 shadow-inner flex flex-col justify-between">
        
        {/* Subtle grid pattern */}
        <div 
          className="absolute inset-0 opacity-10 pointer-events-none" 
          style={{ backgroundImage: 'radial-gradient(circle, #38bdf8 1px, transparent 1px)', backgroundSize: '24px 24px' }}
        />

        {/* Sectors Display */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {sectorData.map((sector) => {
            let borderColor = 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300';
            let badgeColor = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
            
            if (sector.riskLevel === 'Critical') {
              borderColor = 'border-rose-500 bg-rose-950/60 text-rose-300 ring-2 ring-rose-500/30 animate-pulse';
              badgeColor = 'bg-rose-500/30 text-rose-200 border-rose-500/50';
            } else if (sector.riskLevel === 'Moderate') {
              borderColor = 'border-amber-500/60 bg-amber-950/40 text-amber-300';
              badgeColor = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
            }

            return (
              <div
                key={sector.id}
                className={`p-3 rounded-xl border backdrop-blur-xs transition-all flex flex-col justify-between ${borderColor}`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white tracking-wide">{sector.name}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${badgeColor}`}>
                      {sector.riskLevel}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center space-x-2 text-[11px] text-slate-300 font-mono">
                    <span>Herd: {sector.total}</span>
                    {sector.quarantined > 0 && (
                      <span className="text-rose-400 font-bold">• {sector.quarantined} Quarantined</span>
                    )}
                    {sector.observation > 0 && (
                      <span className="text-amber-300">• {sector.observation} Monitored</span>
                    )}
                  </div>
                </div>

                <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Sector Status:</span>
                  <span className="font-semibold text-slate-200">
                    {sector.quarantined > 0 ? 'Bio-Hazard Alert' : sector.observation > 0 ? 'Observation' : 'Clear'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Spatial Biosecurity Advisory Footer */}
        <div className="relative z-10 flex flex-wrap items-center justify-between text-[11px] text-slate-400 border-t border-slate-800 pt-3">
          <div className="flex items-center space-x-2">
            <Wind className="w-3.5 h-3.5 text-slate-400" />
            <span>Prevailing Farm Wind: NE 8 km/h</span>
            <span className="text-slate-600">•</span>
            <Bug className="w-3.5 h-3.5 text-amber-400" />
            <span>Vector Control: Automated Fogging Scheduled</span>
          </div>
          <span className="font-mono text-emerald-400 font-semibold">GIS Map Reference #HS-GEO-91</span>
        </div>

      </div>
    </div>
  );
}
