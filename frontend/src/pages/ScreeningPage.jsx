import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { 
  Upload, ShieldCheck, AlertTriangle, CheckCircle, FileText, 
  HelpCircle, RefreshCw, ArrowRight, Stethoscope, Info, Check, Eye, 
  Send, PhoneCall, Share2, Copy 
} from 'lucide-react';
import GradCamViewer from '../components/GradCamViewer';

export default function ScreeningPage({ 
  healthInfo, 
  onRefreshHealth, 
  onNavigate, 
  preselectedAnimal,
  onOpenPassport 
}) {
  const [animals, setAnimals] = useState([]);
  const [selectedTag, setSelectedTag] = useState(preselectedAnimal?.tag_id || '');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [lesionSite, setLesionSite] = useState('Flank / Ribcage');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [screeningResult, setScreeningResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [copiedAlert, setCopiedAlert] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadAnimals();
  }, []);

  useEffect(() => {
    if (preselectedAnimal) {
      setSelectedTag(preselectedAnimal.tag_id);
    }
  }, [preselectedAnimal]);

  const loadAnimals = async () => {
    try {
      const data = await api.getAnimals();
      setAnimals(data);
      if (!selectedTag && data.length > 0) {
        setSelectedTag(data[0].tag_id);
      }
    } catch (err) {
      console.error('Failed to load cattle directory:', err);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    validateAndSetFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    validateAndSetFile(file);
  };

  const validateAndSetFile = (file) => {
    setErrorMessage('');
    if (!file) return;

    // Validate type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setErrorMessage('Invalid file format. Please upload a JPEG, PNG, or WebP photograph.');
      return;
    }

    // Validate size (10 MB)
    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage('File size exceeds 10MB limit.');
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setScreeningResult(null);
  };

  const clearSelection = () => {
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setScreeningResult(null);
    setErrorMessage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage('Please select or drag-and-drop a skin photograph.');
      return;
    }
    if (!selectedTag) {
      setErrorMessage('Please select a registered Cattle Ear Tag ID.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setUploadProgressText('Uploading & validating image integrity...');

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('tag_id', selectedTag);

    try {
      setTimeout(() => setUploadProgressText('Executing MobileNetV2 feature extraction...'), 400);
      setTimeout(() => setUploadProgressText('Computing Grad-CAM convolutional activation map...'), 800);
      
      const result = await api.predictScreening(formData);
      setScreeningResult(result);
    } catch (err) {
      setErrorMessage(err.message || 'Screening request failed.');
    } finally {
      setIsSubmitting(false);
      setUploadProgressText('');
    }
  };

  // Helper for decision styling
  const getDecisionDetails = (decision) => {
    switch (decision) {
      case 'LSD Suspected':
        return {
          title: 'High Suspicion of Lumpy Skin Disease (LSD)',
          color: 'rose',
          bgColor: 'bg-rose-50',
          borderColor: 'border-rose-200',
          textColor: 'text-rose-900',
          badgeColor: 'bg-rose-600 text-white',
          icon: <AlertTriangle className="w-5 h-5 text-rose-600" />
        };
      case 'Normal':
        return {
          title: 'Normal Skin Baseline (No Prominent Nodules)',
          color: 'emerald',
          bgColor: 'bg-emerald-50',
          borderColor: 'border-emerald-200',
          textColor: 'text-emerald-900',
          badgeColor: 'bg-emerald-600 text-white',
          icon: <CheckCircle className="w-5 h-5 text-emerald-600" />
        };
      case 'Referred to Veterinarian':
        return {
          title: 'Equivocal / Borderline — Routed to Veterinary Review',
          color: 'amber',
          bgColor: 'bg-amber-50',
          borderColor: 'border-amber-200',
          textColor: 'text-amber-900',
          badgeColor: 'bg-amber-600 text-white',
          icon: <Stethoscope className="w-5 h-5 text-amber-600" />
        };
      default:
        return {
          title: 'AI Model Unavailable (Real Diagnosis Disabled)',
          color: 'slate',
          bgColor: 'bg-slate-50',
          borderColor: 'border-slate-300',
          textColor: 'text-slate-800',
          badgeColor: 'bg-slate-700 text-white',
          icon: <AlertTriangle className="w-5 h-5 text-slate-600" />
        };
    }
  };

  const selectedAnimalObj = animals.find(a => a.tag_id === selectedTag);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
          <ShieldCheck className="w-7 h-7 text-emerald-600" />
          <span>Lumpy Skin Disease AI Screening Studio</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Upload high-resolution photographs of cutaneous cattle lesions for MobileNetV2 transfer learning screening and Grad-CAM explainability.
        </p>
      </div>

      {/* Main Screening Form */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
        
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Step 1: Animal Identification */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              Step 1: Select Cattle Profile
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <select
                  value={selectedTag}
                  onChange={(e) => setSelectedTag(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  required
                >
                  <option value="" disabled>Select Cattle by Ear Tag ID...</option>
                  {animals.map((a) => (
                    <option key={a.id} value={a.tag_id}>
                      {a.tag_id} — {a.name} ({a.breed}, {a.age_months}m, Status: {a.health_status})
                    </option>
                  ))}
                </select>
              </div>

              {selectedAnimalObj && (
                <div className="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <span className="font-bold text-slate-800">{selectedAnimalObj.name}</span>
                    <span className="text-[11px] text-slate-500 block">{selectedAnimalObj.breed}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenPassport && onOpenPassport(selectedAnimalObj)}
                    className="text-emerald-700 hover:text-emerald-800 text-[11px] font-semibold flex items-center"
                  >
                    <span>Passport</span>
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Anatomical Site & Photograph Upload */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2 gap-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Step 2: Upload Cutaneous Lesion Photograph
              </label>
              
              <div className="flex items-center space-x-2 text-xs">
                <span className="text-slate-500 font-medium">Lesion Anatomical Site:</span>
                <select
                  value={lesionSite}
                  onChange={(e) => setLesionSite(e.target.value)}
                  className="px-2.5 py-1 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 font-semibold focus:bg-white outline-none"
                >
                  <option value="Flank / Ribcage">Flank & Ribcage</option>
                  <option value="Neck & Dewlap">Neck & Dewlap</option>
                  <option value="Udder & Perineum">Udder & Perineum</option>
                  <option value="Head & Muzzle">Head & Muzzle</option>
                  <option value="Back & Spine">Back & Spine</option>
                  <option value="Legs & Limbs">Legs & Limbs</option>
                </select>
              </div>
            </div>

            {!previewUrl ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/20 rounded-2xl p-8 text-center cursor-pointer transition-all space-y-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Click to browse or drag and drop cattle skin photo
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Accepts JPEG, PNG, or WebP (Max: 10 MB, minimum 224x224px recommended)
                  </p>
                </div>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 aspect-video max-h-72 mx-auto flex items-center justify-center">
                <img
                  src={previewUrl}
                  alt="Selected preview"
                  className="w-full h-full object-contain"
                />
                <div className="absolute top-3 right-3 flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="px-3 py-1.5 rounded-lg bg-black/70 hover:bg-black/90 text-white text-xs font-semibold backdrop-blur-md transition-colors"
                  >
                    Change Image
                  </button>
                </div>
                <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-lg">
                  {selectedFile?.name} ({(selectedFile?.size / 1024).toFixed(1)} KB)
                </div>
              </div>
            )}

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
            />
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Model Not Ready Advisory */}
          {healthInfo && !healthInfo.model_ready && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start space-x-2.5">
              <Info className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Notice: AI Model Artifact Not Detected.</strong> Real MobileNetV2 diagnosis is disabled. Submitting will upload and archive the image into the cattle's permanent passport as an unanalyzed record without fabricating fake diagnostic scores.
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex items-center justify-end space-x-3">
            {previewUrl && (
              <button
                type="button"
                onClick={clearSelection}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold"
              >
                Reset
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting || !selectedFile}
              className={`px-6 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all flex items-center space-x-2 ${
                isSubmitting || !selectedFile
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200'
              }`}
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>{uploadProgressText || 'Processing Screening...'}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Run AI Lesion Screening</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>

      {/* Results Section */}
      {screeningResult && (
        <div className="space-y-6 pt-2">
          
          {(() => {
            const details = getDecisionDetails(screeningResult.screening_decision);
            const score = screeningResult.raw_score;

            return (
              <div className={`bg-white rounded-2xl border ${details.borderColor} shadow-sm overflow-hidden`}>
                
                {/* Decision Header */}
                <div className={`${details.bgColor} p-5 border-b ${details.borderColor} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-white rounded-xl shadow-xs">
                      {details.icon}
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Screening Result for {screeningResult.animal_tag}
                      </span>
                      <h3 className={`text-base font-black ${details.textColor}`}>
                        {details.title}
                      </h3>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-bold self-start sm:self-center ${details.badgeColor}`}>
                    {screeningResult.screening_decision}
                  </span>
                </div>

                {/* Score & Threshold Gauge */}
                <div className="p-6 space-y-6">
                  
                  {score !== null && score !== undefined ? (
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                            MobileNetV2 Sigmoid Output Score:
                          </span>
                          <span className="text-2xl font-black font-mono text-slate-900">
                            {score.toFixed(4)}
                          </span>
                          <span className="text-xs text-slate-500 ml-2">
                            (Confidence Category: <strong>{screeningResult.confidence_category}</strong>)
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 max-w-xs bg-white p-2 rounded-lg border border-slate-200">
                          <strong>Note:</strong> This raw score is an uncalibrated sigmoid output and does not represent an exact biological probability of infection.
                        </div>
                      </div>

                      {/* Threshold Visual Bar */}
                      <div className="space-y-1.5 pt-2">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                          <span>0.00 (Normal Baseline)</span>
                          <span className="text-amber-700 font-semibold">0.30 - 0.70 (Uncertainty Zone)</span>
                          <span className="text-rose-700 font-semibold">1.00 (High Suspicion)</span>
                        </div>
                        <div className="relative h-4 bg-slate-200 rounded-full overflow-hidden flex">
                          <div className="w-[30%] bg-emerald-400" title="Normal: <= 0.30" />
                          <div className="w-[40%] bg-amber-400" title="Referred to Vet: 0.30 - 0.70" />
                          <div className="w-[30%] bg-rose-400" title="LSD Suspected: >= 0.70" />
                        </div>
                        {/* Needle Marker */}
                        <div className="relative h-4 -mt-4 pointer-events-none">
                          <div
                            className="absolute top-0 bottom-0 w-1 bg-slate-900 shadow-md transform -translate-x-1/2"
                            style={{ left: `${Math.min(Math.max(score * 100, 2), 98)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs text-slate-600">
                      <strong>AI Output:</strong> Model was in unready state; no numerical score calculated.
                    </div>
                  )}

                  {/* Automated Reasoning & Clinical Recommendation */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <span className="font-bold text-slate-800 block">Automated AI Assessment:</span>
                      <p className="text-slate-600 leading-relaxed">{screeningResult.decision_reasoning}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100 space-y-1">
                      <span className="font-bold text-emerald-900 block">Recommended Action Plan:</span>
                      <p className="text-emerald-800 leading-relaxed">{screeningResult.recommendation}</p>
                    </div>
                  </div>

                  {/* Grad-CAM Visual Heatmap */}
                  <GradCamViewer
                    originalUrl={screeningResult.original_image_url}
                    gradcamUrl={screeningResult.gradcam_image_url}
                    title="Screening Visual Explainability (Grad-CAM)"
                  />

                  {/* Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between pt-3 border-t border-slate-100 gap-3">
                    <div className="text-xs text-slate-500">
                      Record logged in database (ID #{screeningResult.screening_id}).
                    </div>
                    <div className="flex items-center space-x-2">
                      {screeningResult.screening_decision !== 'Normal' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setShowDispatchModal(true)}
                            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs flex items-center space-x-1.5 transition-colors"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Dispatch Alert to Vet</span>
                          </button>

                          <button
                            onClick={() => onNavigate('reviews')}
                            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs flex items-center space-x-1.5 transition-colors"
                          >
                            <Stethoscope className="w-4 h-4" />
                            <span>Open Triage Queue</span>
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => selectedAnimalObj && onOpenPassport && onOpenPassport(selectedAnimalObj)}
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors flex items-center space-x-1.5"
                      >
                        <FileText className="w-4 h-4" />
                        <span>View Animal Passport History</span>
                      </button>
                    </div>
                  </div>

                </div>

              </div>
            );
          })()}

        </div>
      )}

      {/* Emergency Veterinary Dispatch Modal */}
      {showDispatchModal && screeningResult && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Veterinary Emergency Dispatch</h3>
                  <p className="text-[11px] text-slate-400">Direct notification to on-duty veterinary officer</p>
                </div>
              </div>
              <button
                onClick={() => setShowDispatchModal(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            <div className="text-xs space-y-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="font-bold text-slate-800 block">Pre-composed Veterinary Dispatch Notice:</span>
                <p className="font-mono text-[11px] text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200 leading-relaxed whitespace-pre-wrap">
{`🚨 HERDSHIELD VET ALERT:
Case: ${screeningResult.screening_decision.toUpperCase()}
Cattle: ${screeningResult.animal_tag} (${selectedAnimalObj?.name || 'Cattle'})
Breed: ${selectedAnimalObj?.breed || 'Bovine'}
Location: ${selectedAnimalObj?.location || 'Main Barn'}
Site: ${lesionSite}
Model Sigmoid Score: ${screeningResult.raw_score !== null ? screeningResult.raw_score.toFixed(4) : 'Offline'}
Immediate stall isolation & clinical PCR recommended.
Passport Link: ${window.location.origin}/?passport=${screeningResult.animal_tag}`}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `🚨 HERDSHIELD VET ALERT:\nCase: ${screeningResult.screening_decision}\nCattle: ${screeningResult.animal_tag} (${selectedAnimalObj?.name})\nLocation: ${selectedAnimalObj?.location}\nSite: ${lesionSite}\nScore: ${screeningResult.raw_score}\nPassport: ${window.location.origin}/?passport=${screeningResult.animal_tag}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs text-center flex items-center justify-center space-x-1.5 transition-colors shadow-sm"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Send WhatsApp</span>
                </a>

                <a
                  href={`sms:?body=${encodeURIComponent(
                    `HERDSHIELD ALERT: Cattle ${screeningResult.animal_tag} flagged ${screeningResult.screening_decision}. Location: ${selectedAnimalObj?.location}. Please inspect.`
                  )}`}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs text-center flex items-center justify-center space-x-1.5 transition-colors shadow-sm"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Send SMS Alert</span>
                </a>
              </div>

              <button
                type="button"
                onClick={() => {
                  const text = `🚨 HERDSHIELD VET ALERT:\nCase: ${screeningResult.screening_decision}\nCattle: ${screeningResult.animal_tag} (${selectedAnimalObj?.name})\nLocation: ${selectedAnimalObj?.location}\nPassport: ${window.location.origin}/?passport=${screeningResult.animal_tag}`;
                  navigator.clipboard.writeText(text);
                  setCopiedAlert(true);
                  setTimeout(() => setCopiedAlert(false), 2000);
                }}
                className="w-full py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center space-x-1"
              >
                {copiedAlert ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedAlert ? 'Copied Alert to Clipboard!' : 'Copy Alert Text'}</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

