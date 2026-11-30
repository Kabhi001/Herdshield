import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { 
  FileText, Shield, Calendar, MapPin, Tag, HeartPulse, 
  ChevronRight, AlertTriangle, CheckCircle, Clock, Stethoscope, 
  Printer, QrCode, Share2, Download, Check 
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import GradCamViewer from './GradCamViewer';

export default function AnimalPassport({ animal, onClose, onScreenAnimal }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedScreening, setSelectedScreening] = useState(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!animal) return;
    loadHistory();
  }, [animal]);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const records = await api.getAnimalHistory(animal.tag_id);
      setHistory(records);
      if (records.length > 0) {
        setSelectedScreening(records[0]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load screening history.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Healthy':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 flex items-center space-x-1"><CheckCircle className="w-3.5 h-3.5 mr-1" />Healthy</span>;
      case 'Under Observation':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 flex items-center space-x-1"><AlertTriangle className="w-3.5 h-3.5 mr-1" />Under Observation</span>;
      case 'Quarantined':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-rose-100 text-rose-800 flex items-center space-x-1"><AlertTriangle className="w-3.5 h-3.5 mr-1" />Quarantined</span>;
      case 'Recovered':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-teal-100 text-teal-800 flex items-center space-x-1"><CheckCircle className="w-3.5 h-3.5 mr-1" />Recovered</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-800">{status}</span>;
    }
  };

  const getDecisionBadge = (decision) => {
    switch (decision) {
      case 'LSD Suspected':
        return <span className="px-2 py-0.5 text-xs font-bold rounded-md bg-rose-100 text-rose-800">LSD Suspected</span>;
      case 'Normal':
        return <span className="px-2 py-0.5 text-xs font-bold rounded-md bg-emerald-100 text-emerald-800">Normal</span>;
      case 'Referred to Veterinarian':
        return <span className="px-2 py-0.5 text-xs font-bold rounded-md bg-amber-100 text-amber-800">Referred to Vet</span>;
      default:
        return <span className="px-2 py-0.5 text-xs font-medium rounded-md bg-slate-100 text-slate-700">{decision}</span>;
    }
  };

  const passportUrl = `${window.location.origin}/?passport=${animal?.tag_id}`;

  const copyPassportLink = () => {
    navigator.clipboard.writeText(passportUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (!animal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200">
        
        {/* Passport Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white p-6 rounded-t-2xl relative">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-600/30 border border-emerald-400/40 flex items-center justify-center text-emerald-400 flex-shrink-0">
                <Shield className="w-8 h-8" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold">
                    Official Livestock Health Passport
                  </span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-400/30">
                    Verified ID
                  </span>
                </div>
                <h2 className="text-2xl font-black tracking-tight">{animal.name} ({animal.tag_id})</h2>
                <p className="text-xs text-slate-300 mt-0.5">Breed: {animal.breed} • Database Profile #{animal.id}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowQrModal(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-300 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
                title="View & Print QR Code for Ear Tag"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Ear Tag QR</span>
              </button>
              <button
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center space-x-1.5 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Certificate</span>
              </button>
              {onClose && (
                <button
                  onClick={onClose}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-sm font-bold transition-colors ml-1"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Passport Body */}
        <div className="p-6 space-y-6">

          {/* Quick Metrics & Bio */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Current Health Status</span>
              <div className="mt-1">{getStatusBadge(animal.health_status)}</div>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Age & Gender</span>
              <span className="font-semibold text-slate-800 text-sm mt-1 block">
                {animal.age_months} Months ({animal.gender})
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Current Stall / Location</span>
              <span className="font-semibold text-slate-800 text-sm mt-1 block flex items-center">
                <MapPin className="w-3.5 h-3.5 text-slate-400 mr-1" />
                {animal.location || 'Barn A'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Registered Date</span>
              <span className="font-semibold text-slate-800 text-sm mt-1 block flex items-center">
                <Calendar className="w-3.5 h-3.5 text-slate-400 mr-1" />
                {new Date(animal.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>

          {/* Caretaker Clinical Notes & QR Preview Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-emerald-50/40 border border-emerald-100 rounded-xl p-3.5 text-xs text-slate-700">
            <div className="flex-1">
              <span className="font-bold text-emerald-900 block mb-0.5">Pedigree & Veterinary Notes:</span>
              <p className="text-slate-600 leading-relaxed">{animal.notes || 'Routine herd surveillance, deworming and primary vaccination recorded.'}</p>
            </div>
            <div className="flex items-center space-x-2 pt-2 sm:pt-0 sm:border-l sm:border-emerald-200/60 sm:pl-4">
              <button
                onClick={copyPassportLink}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-semibold flex items-center space-x-1"
              >
                {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Share2 className="w-3 h-3" />}
                <span>{copiedLink ? 'Copied Link!' : 'Share Passport'}</span>
              </button>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-between pt-2">
            <h3 className="font-bold text-base text-slate-900 flex items-center space-x-2">
              <HeartPulse className="w-5 h-5 text-emerald-600" />
              <span>Screening & Clinical Audit History ({history.length} records)</span>
            </h3>
            {onScreenAnimal && (
              <button
                onClick={() => onScreenAnimal(animal)}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors flex items-center space-x-1.5"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>New Skin Screening</span>
              </button>
            )}
          </div>

          {/* History List & Detail */}
          {loading ? (
            <div className="text-center py-10 text-slate-400 text-sm">Loading historical health records...</div>
          ) : error ? (
            <div className="p-4 bg-rose-50 text-rose-700 text-xs rounded-xl">{error}</div>
          ) : history.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-slate-500 text-xs">
              No historical screenings recorded yet for {animal.name}.
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Timeline Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Date & Time</th>
                      <th className="px-3 py-2 text-left font-semibold">Screening Decision</th>
                      <th className="px-3 py-2 text-left font-semibold">Raw Model Score</th>
                      <th className="px-3 py-2 text-left font-semibold">Confidence</th>
                      <th className="px-3 py-2 text-left font-semibold">Vet Reviews</th>
                      <th className="px-3 py-2 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {history.map((record) => (
                      <tr 
                        key={record.id} 
                        className={`hover:bg-slate-50 cursor-pointer transition-colors ${
                          selectedScreening?.id === record.id ? 'bg-emerald-50/60 font-semibold' : ''
                        }`}
                        onClick={() => setSelectedScreening(record)}
                      >
                        <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                          {new Date(record.created_at).toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5">{getDecisionBadge(record.screening_decision)}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-600">
                          {record.raw_score !== null && record.raw_score !== undefined
                            ? record.raw_score.toFixed(4)
                            : 'N/A (Offline)'}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{record.confidence_category}</td>
                        <td className="px-3 py-2.5">
                          {record.vet_reviews && record.vet_reviews.length > 0 ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800">
                              {record.vet_reviews[0].clinical_decision}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Pending Review</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right text-emerald-600 font-semibold text-[11px]">
                          View Analysis →
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Selected Screening Deep Dive & Grad-CAM */}
              {selectedScreening && (
                <div className="mt-4 pt-4 border-t border-slate-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-800 flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-emerald-600" />
                      <span>Screening Record #{selectedScreening.id} — {new Date(selectedScreening.created_at).toLocaleString()}</span>
                    </h4>
                  </div>

                  {/* Decision Reasoning Box */}
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1">
                    <span className="font-bold text-slate-900 block">Automated AI Assessment & Reasoning:</span>
                    <p className="leading-relaxed">{selectedScreening.decision_reasoning || 'No additional reasoning provided.'}</p>
                  </div>

                  {/* Visual Explainability */}
                  <GradCamViewer
                    originalUrl={selectedScreening.original_image_url}
                    gradcamUrl={selectedScreening.gradcam_image_url}
                    title="Screening Visual Explainability (Grad-CAM)"
                  />

                  {/* Veterinary Reviews Ledger */}
                  {selectedScreening.vet_reviews && selectedScreening.vet_reviews.length > 0 && (
                    <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 text-xs space-y-2">
                      <div className="flex items-center justify-between border-b border-teal-200/60 pb-2">
                        <span className="font-bold text-teal-900 flex items-center">
                          <Stethoscope className="w-4 h-4 mr-1 text-teal-700" />
                          Veterinary Clinical Review Confirmation
                        </span>
                        <span className="text-[11px] text-teal-700">
                          Reviewed: {new Date(selectedScreening.vet_reviews[0].reviewed_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-teal-950 pt-1">
                        <div>
                          <span className="text-teal-700 text-[11px] block">Attending Veterinarian:</span>
                          <span className="font-semibold">{selectedScreening.vet_reviews[0].veterinarian_name}</span> (Lic: {selectedScreening.vet_reviews[0].license_number})
                        </div>
                        <div>
                          <span className="text-teal-700 text-[11px] block">Final Clinical Decision:</span>
                          <span className="font-bold text-teal-900">{selectedScreening.vet_reviews[0].clinical_decision}</span>
                        </div>
                      </div>
                      {selectedScreening.vet_reviews[0].treatment_plan && (
                        <div>
                          <span className="text-teal-700 text-[11px] block">Prescribed Treatment:</span>
                          <p className="bg-white/70 p-2 rounded border border-teal-100">{selectedScreening.vet_reviews[0].treatment_plan}</p>
                        </div>
                      )}
                      {selectedScreening.vet_reviews[0].review_notes && (
                        <div>
                          <span className="text-teal-700 text-[11px] block">Clinical Notes:</span>
                          <p className="italic text-teal-900">{selectedScreening.vet_reviews[0].review_notes}</p>
                        </div>
                      )}
                    </div>
                  )}

                </div>
              )}

            </div>
          )}

        </div>

      </div>

      {/* QR Code Ear Tag Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-lg text-slate-900">Physical Ear Tag QR Code</h3>
              <p className="text-xs text-slate-500 mt-1">
                Scan with any smartphone camera to open {animal.name}'s verified passport.
              </p>
            </div>

            {/* Printable Ear Tag Card */}
            <div className="bg-amber-50/80 border-2 border-amber-300 rounded-2xl p-5 space-y-3 shadow-inner">
              <div className="flex items-center justify-between text-[11px] font-mono text-amber-900 font-bold border-b border-amber-200 pb-1">
                <span>HERDSHIELD RFID/TAG</span>
                <span>{animal.tag_id}</span>
              </div>
              <div className="bg-white p-3 rounded-xl shadow-xs inline-block">
                <QRCodeSVG
                  value={passportUrl}
                  size={150}
                  level="H"
                  includeMargin={false}
                />
              </div>
              <div className="text-xs font-black text-slate-900 tracking-wider">
                {animal.name.toUpperCase()}
              </div>
              <div className="text-[10px] text-slate-500">
                Breed: {animal.breed} • Age: {animal.age_months}m
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center space-x-1"
              >
                <Printer className="w-3.5 h-3.5 mr-1" />
                <span>Print Tag</span>
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
