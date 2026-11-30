import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Cpu, Stethoscope } from 'lucide-react';

export default function StatusBanner({ healthInfo, onRefresh }) {
  if (!healthInfo) return null;

  const { model_ready, model_path, thresholds, disclaimer } = healthInfo;

  return (
    <div className="space-y-3 mb-6">
      
      {/* 1. Mandatory Clinical & Ethical Disclaimer */}
      <div className="bg-slate-900 text-slate-200 text-xs rounded-xl p-3 sm:p-4 shadow-sm border border-slate-800 flex items-start space-x-3">
        <Stethoscope className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1 leading-relaxed">
          <span className="font-semibold text-emerald-400 uppercase tracking-wider mr-2">
            Clinical Decision Support Disclaimer:
          </span>
          {disclaimer}
        </div>
      </div>

      {/* 2. Model Readiness Banner (Requirement 4 & 5) */}
      {!model_ready ? (
        <div className="bg-amber-50 border-l-4 border-amber-500 rounded-r-xl p-4 shadow-sm text-amber-900">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-amber-900 flex items-center space-x-2">
                  <span>AI Screening Model is Currently NOT READY</span>
                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-200 text-amber-900 rounded-full">
                    Diagnosis Disabled
                  </span>
                </h4>
                <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                  No genuine trained model was detected at <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-amber-900">{model_path}</code>.
                  In accordance with medical safety principles, <strong>HerdShield does not fabricate results or use random dummy classifiers</strong>.
                </p>
                <div className="mt-2 text-xs bg-amber-100/70 p-2.5 rounded-lg text-amber-950 font-mono">
                  <strong>To enable real MobileNetV2 diagnosis:</strong><br />
                  1. Place labeled dataset in <code className="font-bold">training/data/</code> (classes: <code className="font-bold">LSD</code> and <code className="font-bold">Normal</code>)<br />
                  2. Run: <code className="font-bold text-emerald-800">python training/train_mobilenetv2.py</code>
                </div>
              </div>
            </div>
            {onRefresh && (
              <button
                onClick={onRefresh}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-900 transition-colors ml-3 whitespace-nowrap"
              >
                Re-check Model
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 shadow-sm text-emerald-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-emerald-900">MobileNetV2 Active & Loaded</span>
              <p className="text-emerald-700 text-[11px]">
                Configured with 3-tier safety thresholds (Normal ≤ {thresholds?.threshold_normal ?? 0.30} | Uncertain {thresholds?.uncertainty_band ?? '(0.30 - 0.70)'} | LSD Suspected ≥ {thresholds?.threshold_lsd ?? 0.70})
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2 text-[11px] font-medium text-emerald-800 bg-emerald-100/60 px-2.5 py-1 rounded-md self-start sm:self-center">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Grad-CAM Explainability Enabled</span>
          </div>
        </div>
      )}

    </div>
  );
}

