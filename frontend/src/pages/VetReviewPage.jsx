import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { 
  Stethoscope, AlertTriangle, CheckCircle, Clock, ShieldAlert, 
  FileCheck, UserCheck, Check, Layers, MapPin, Eye, Lock 
} from 'lucide-react';
import GradCamViewer from '../components/GradCamViewer';

export default function VetReviewPage({ onOpenPassport, userRole = 'caretaker', onToggleRole }) {
  const [referredCases, setReferredCases] = useState([]);
  const [includeReviewed, setIncludeReviewed] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [error, setError] = useState('');

  const isVet = userRole === 'veterinarian';

  // Clinical Review Form State
  const [reviewForm, setReviewForm] = useState({
    veterinarian_name: 'Dr. S. Nair, MVSc',
    license_number: 'VET-IND-4821',
    clinical_decision: 'Confirmed LSD',
    treatment_plan: 'Broad-spectrum antibiotic coverage (Oxytetracycline), NSAID antipyretic (Flunixin Meglumine), antiseptic wound spray, and vector netting stall installation.',
    isolation_recommended: true,
    review_notes: 'Circumscribed cutaneous nodules with characteristic necrotic core. PCR sampling ordered.',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadReferredCases();
  }, [includeReviewed]);

  const loadReferredCases = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getReferredCases(includeReviewed);
      setReferredCases(data);
      if (data.length > 0 && !selectedCase) {
        setSelectedCase(data[0]);
      } else if (data.length === 0) {
        setSelectedCase(null);
      }
    } catch (err) {
      setError('Failed to load referred cases.');
    } finally {
      setLoading(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCase) return;

    if (!isVet) {
      setError('Permission Denied: Only users in Licensed Veterinarian role can confirm diagnoses and issue quarantine orders.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSubmitSuccess('');

    try {
      await api.submitVetReview({
        screening_id: selectedCase.id,
        veterinarian_name: reviewForm.veterinarian_name.trim(),
        license_number: reviewForm.license_number.trim(),
        clinical_decision: reviewForm.clinical_decision,
        treatment_plan: reviewForm.treatment_plan,
        isolation_recommended: reviewForm.isolation_recommended,
        review_notes: reviewForm.review_notes,
      });

      setSubmitSuccess(`Review logged successfully for Screening #${selectedCase.id}! Animal passport status updated.`);
      
      // Reload queue
      setTimeout(() => {
        loadReferredCases();
        setSubmitSuccess('');
      }, 1500);

    } catch (err) {
      setError(err.message || 'Failed to submit veterinary review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Stethoscope className="w-7 h-7 text-emerald-600" />
            <span>Veterinary Clinical Review & Triage Portal</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Clinical validation queue for AI-flagged cases (High-suspicion LSD & Borderline uncertainty referrals).
          </p>
        </div>

        {/* Right Toggle */}
        <div className="flex items-center space-x-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 shadow-xs self-start sm:self-center">
          <input
            type="checkbox"
            id="includeReviewedToggle"
            checked={includeReviewed}
            onChange={(e) => setIncludeReviewed(e.target.checked)}
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
          />
          <label htmlFor="includeReviewedToggle" className="cursor-pointer">
            Include already-reviewed cases
          </label>
        </div>
      </div>

      {/* Role Notice Banner */}
      {!isVet && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Lock className="w-4 h-4 text-amber-700 flex-shrink-0" />
            <span>
              <strong>Caretaker View:</strong> You are currently viewing cases in Read-Only Caretaker Mode. To sign off on clinical diagnoses or quarantine orders, switch to Veterinarian Mode.
            </span>
          </div>
          <button
            onClick={onToggleRole}
            className="px-3 py-1 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold transition-colors whitespace-nowrap ml-3"
          >
            Switch to Vet Mode
          </button>
        </div>
      )}

      {/* Main Split Layout: Triage List & Review Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (5 cols): Case Queue */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">
              Active Referrals ({referredCases.length})
            </h3>
            <span className="text-[11px] text-slate-400">Select to inspect</span>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-400 text-xs">Loading referral queue...</div>
          ) : referredCases.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-slate-500 text-xs space-y-1">
              <CheckCircle className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
              <p className="font-semibold text-slate-800">Triage Queue is Clear!</p>
              <p className="text-slate-400 text-[11px]">No pending referred or high-suspicion cases requiring review.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[700px] overflow-y-auto pr-1">
              {referredCases.map((c) => {
                const isSelected = selectedCase?.id === c.id;
                const isLsd = c.screening_decision === 'LSD Suspected';
                const hasReview = c.vet_reviews && c.vet_reviews.length > 0;

                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCase(c)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/50 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-900 flex-shrink-0">
                          <img src={c.original_image_url} alt="Lesion" className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-black text-xs text-slate-900">{c.animal_name}</span>
                            <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                              {c.animal_tag}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400 block mt-0.5">
                            {new Date(c.created_at).toLocaleDateString()} at {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        {isLsd ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                            LSD Suspected
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            Referred
                          </span>
                        )}
                        <span className="block font-mono text-[10px] text-slate-400 mt-0.5">
                          {c.raw_score !== null ? `Score: ${c.raw_score.toFixed(3)}` : 'Offline'}
                        </span>
                      </div>
                    </div>

                    {hasReview && (
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-teal-800">
                        <span className="font-medium flex items-center">
                          <Check className="w-3 h-3 mr-1 text-teal-600" />
                          Reviewed: {c.vet_reviews[0].clinical_decision}
                        </span>
                        <span className="text-slate-400 text-[10px]">
                          by {c.vet_reviews[0].veterinarian_name}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column (7 cols): Clinical Workspace */}
        <div className="lg:col-span-7 space-y-4">
          
          {selectedCase ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
              
              {/* Case Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Case Inspection #{selectedCase.id}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="font-mono text-xs font-semibold text-slate-600">
                      {selectedCase.animal_tag}
                    </span>
                  </div>
                  <h2 className="text-lg font-black text-slate-900 mt-0.5">
                    {selectedCase.animal_name} — Screening Audit
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPassport && onOpenPassport({ tag_id: selectedCase.animal_tag, name: selectedCase.animal_name, id: selectedCase.animal_id })}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-lg flex items-center space-x-1 self-start sm:self-center"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Open Full Passport</span>
                </button>
              </div>

              {/* Success / Error notification */}
              {submitSuccess && (
                <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{submitSuccess}</span>
                </div>
              )}
              {error && (
                <div className="p-3 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl text-xs flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* AI Automated Reasoning Box */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1">
                <span className="font-bold text-slate-800 block">AI Screening Rationale:</span>
                <p className="text-slate-600 leading-relaxed">{selectedCase.decision_reasoning}</p>
                <div className="text-[11px] text-slate-400 font-mono pt-1">
                  Model Output: {selectedCase.raw_score !== null ? selectedCase.raw_score.toFixed(4) : 'N/A'} (Triage: {selectedCase.screening_decision})
                </div>
              </div>

              {/* Grad-CAM Explainability Component */}
              <GradCamViewer
                originalUrl={selectedCase.original_image_url}
                gradcamUrl={selectedCase.gradcam_image_url}
                title="Lesion Heatmap Audit (Grad-CAM)"
              />

              {/* Clinical Review Form */}
              <form onSubmit={handleReviewSubmit} className="space-y-4 pt-2 border-t border-slate-100 text-xs">
                <h4 className="font-bold text-sm text-slate-900 flex items-center space-x-2">
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  <span>Veterinarian Clinical Assessment & Prescription</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Attending Veterinarian *</label>
                    <input
                      type="text"
                      required
                      disabled={!isVet}
                      value={reviewForm.veterinarian_name}
                      onChange={(e) => setReviewForm({ ...reviewForm, veterinarian_name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-none disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Veterinary Council Reg # *</label>
                    <input
                      type="text"
                      required
                      disabled={!isVet}
                      value={reviewForm.license_number}
                      onChange={(e) => setReviewForm({ ...reviewForm, license_number: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono focus:bg-white outline-none disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Clinical Decision *</label>
                    <select
                      value={reviewForm.clinical_decision}
                      disabled={!isVet}
                      onChange={(e) => setReviewForm({ ...reviewForm, clinical_decision: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:bg-white outline-none disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      <option value="Confirmed LSD">Confirmed LSD (Pathogenic Lesions)</option>
                      <option value="Confirmed Normal">Confirmed Normal (Benign / Artefact)</option>
                      <option value="Inconclusive - PCR Required">Inconclusive - PCR Laboratory Test Required</option>
                      <option value="Other Dermatitis">Other Dermatitis (Ringworm, Pseudo-LSD, Demodex)</option>
                    </select>
                  </div>

                  <div className="flex items-center pt-5">
                    <label className="flex items-center space-x-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!isVet}
                        checked={reviewForm.isolation_recommended}
                        onChange={(e) => setReviewForm({ ...reviewForm, isolation_recommended: e.target.checked })}
                        className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer disabled:cursor-not-allowed"
                      />
                      <span className="font-bold text-rose-800">
                        Recommend Immediate Quarantine Isolation
                      </span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Treatment Protocol & Bio-Security Plan</label>
                  <textarea
                    rows="2"
                    disabled={!isVet}
                    value={reviewForm.treatment_plan}
                    onChange={(e) => setReviewForm({ ...reviewForm, treatment_plan: e.target.value })}
                    placeholder="Prescription antibiotics, fever control, wound spray, insect repellents..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-none disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Clinical Observations & Follow-Up Notes</label>
                  <textarea
                    rows="2"
                    disabled={!isVet}
                    value={reviewForm.review_notes}
                    onChange={(e) => setReviewForm({ ...reviewForm, review_notes: e.target.value })}
                    placeholder="Specific lesion size, mucosal involvement, lymphadenopathy..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-none disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>

                <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={submitting || !isVet}
                    className={`px-6 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all flex items-center space-x-2 ${
                      isVet 
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200' 
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    }`}
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>
                      {submitting 
                        ? 'Submitting Clinical Review...' 
                        : isVet 
                          ? 'Confirm & Sign Clinical Decision' 
                          : 'Veterinarian Authorization Required'}
                    </span>
                  </button>
                </div>

              </form>

            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-400 text-xs">
              Select a screening case from the left triage queue to begin clinical inspection.
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
