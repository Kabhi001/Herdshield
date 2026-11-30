import React, { useState } from 'react';
import { Eye, Sliders, Layers, Sparkles, AlertCircle } from 'lucide-react';

export default function GradCamViewer({ originalUrl, gradcamUrl, title = 'Visual Explainability (Grad-CAM)' }) {
  const [viewMode, setViewMode] = useState('side_by_side'); // 'side_by_side' or 'interactive_blend'
  const [blendOpacity, setBlendOpacity] = useState(60); // 0 to 100

  if (!originalUrl) {
    return (
      <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-8 text-center text-slate-400 text-sm">
        No image available for visual explainability.
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-slate-800">{title}</h4>
            <p className="text-xs text-slate-500">Gradient-weighted Class Activation Mapping for MobileNetV2</p>
          </div>
        </div>

        {gradcamUrl && (
          <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-lg text-xs font-medium text-slate-600">
            <button
              onClick={() => setViewMode('side_by_side')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                viewMode === 'side_by_side' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              Side-by-Side
            </button>
            <button
              onClick={() => setViewMode('interactive_blend')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                viewMode === 'interactive_blend' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'hover:text-slate-900'
              }`}
            >
              Blend Slider
            </button>
          </div>
        )}
      </div>

      {/* Image Display Area */}
      {viewMode === 'side_by_side' || !gradcamUrl ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Original Skin Photo */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Original Skin Photograph</span>
              <span className="text-slate-400 text-[11px]">Input (224x224)</span>
            </div>
            <div className="relative aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-200 shadow-inner flex items-center justify-center">
              <img
                src={originalUrl}
                alt="Original cattle skin upload"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          {/* Grad-CAM Heatmap */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span className="flex items-center space-x-1.5">
                <span>Grad-CAM Activation Map</span>
                <span className="px-1.5 py-0.5 rounded bg-teal-100 text-teal-800 text-[10px]">Convolutional Layer</span>
              </span>
              <span className="text-teal-600 font-mono text-[11px]">Conv_1 Feature Focus</span>
            </div>
            <div className="relative aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-200 shadow-inner flex items-center justify-center">
              {gradcamUrl ? (
                <img
                  src={gradcamUrl}
                  alt="Grad-CAM activation heatmap overlay"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center p-6 text-slate-400 text-xs">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-500" />
                  Grad-CAM heatmap not available for this record (Model was offline during screening).
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Interactive Blend Mode */
        <div className="space-y-4">
          <div className="relative aspect-video max-h-[360px] mx-auto rounded-xl overflow-hidden bg-slate-900 border border-slate-200 shadow-inner flex items-center justify-center">
            {/* Background: Original */}
            <img
              src={originalUrl}
              alt="Original"
              className="absolute inset-0 w-full h-full object-contain"
            />
            {/* Foreground: Grad-CAM overlay with dynamic opacity */}
            <img
              src={gradcamUrl}
              alt="Heatmap"
              style={{ opacity: blendOpacity / 100 }}
              className="absolute inset-0 w-full h-full object-contain transition-opacity duration-75 pointer-events-none"
            />
            <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md text-white text-[11px] px-2.5 py-1 rounded-md">
              Overlay Blend: {blendOpacity}%
            </div>
          </div>

          {/* Opacity Slider Control */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center space-x-4 text-xs">
            <Sliders className="w-4 h-4 text-slate-500 flex-shrink-0" />
            <span className="font-medium text-slate-700 whitespace-nowrap">Heatmap Intensity:</span>
            <input
              type="range"
              min="0"
              max="100"
              value={blendOpacity}
              onChange={(e) => setBlendOpacity(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
            />
            <span className="font-mono text-slate-600 w-10 text-right">{blendOpacity}%</span>
          </div>
        </div>
      )}

      {/* Heatmap Interpretation Legend */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs text-slate-600 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-700">Activation Color Spectrum:</span>
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] text-slate-500">Low Focus (Background)</span>
            <div className="w-24 h-2.5 rounded-full bg-gradient-to-r from-blue-600 via-yellow-400 to-red-600 shadow-inner" />
            <span className="text-[10px] text-slate-700 font-semibold">High Focus (Lesion)</span>
          </div>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          <strong>Veterinary Note:</strong> Warm/red regions indicate skin areas that contributed most heavily to the network's prediction.
          Confirm that hotspots correspond to genuine circumscribed cutaneous nodules rather than mud, hair whorls, or shadows.
        </p>
      </div>

    </div>
  );
}

