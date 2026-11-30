import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { 
  Users, Search, Filter, PlusCircle, ShieldCheck, 
  MapPin, Calendar, HeartPulse, ChevronRight, CheckCircle, AlertTriangle 
} from 'lucide-react';

export default function AnimalsPage({ 
  onSelectAnimalForPassport, 
  onScreenAnimal 
}) {
  const [animals, setAnimals] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  // New Cattle Form State
  const [formData, setFormData] = useState({
    tag_id: '',
    name: '',
    breed: 'Holstein Friesian',
    age_months: 24,
    gender: 'Female',
    health_status: 'Healthy',
    location: 'Main Barn A',
    notes: '',
  });
  const [formError, setFormError] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);

  useEffect(() => {
    loadAnimals();
  }, [search, statusFilter]);

  const loadAnimals = async () => {
    setLoading(true);
    try {
      const data = await api.getAnimals(search, statusFilter);
      setAnimals(data);
    } catch (err) {
      console.error('Failed to load animals:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSubmitting(true);
    try {
      await api.createAnimal({
        ...formData,
        tag_id: formData.tag_id.trim().toUpperCase(),
        age_months: Number(formData.age_months),
      });
      setShowRegisterModal(false);
      setFormData({
        tag_id: '',
        name: '',
        breed: 'Holstein Friesian',
        age_months: 24,
        gender: 'Female',
        health_status: 'Healthy',
        location: 'Main Barn A',
        notes: '',
      });
      loadAnimals();
    } catch (err) {
      setFormError(err.message || 'Failed to register animal.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Healthy':
        return <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">Healthy</span>;
      case 'Under Observation':
        return <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">Observation</span>;
      case 'Quarantined':
        return <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-rose-100 text-rose-800">Quarantined</span>;
      default:
        return <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-slate-800">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Users className="w-7 h-7 text-emerald-600" />
            <span>Digital Livestock Health Passports</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Registered cattle profiles, biometric identification, and historical screening ledgers.
          </p>
        </div>

        <button
          onClick={() => setShowRegisterModal(true)}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-200 transition-all flex items-center space-x-2 self-start sm:self-center"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Register New Cattle</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Ear Tag ID (e.g. COW-101), Name, or Breed..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white outline-none"
          >
            <option value="">All Health Statuses</option>
            <option value="Healthy">Healthy</option>
            <option value="Under Observation">Under Observation</option>
            <option value="Quarantined">Quarantined</option>
            <option value="Recovered">Recovered</option>
          </select>
        </div>
      </div>

      {/* Cattle Passport Cards Grid */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-xs">Loading livestock registry...</div>
      ) : animals.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dashed border-slate-200 rounded-2xl text-slate-500 text-xs space-y-2">
          <p>No cattle found matching the search criteria.</p>
          <button
            onClick={() => { setSearch(''); setStatusFilter(''); }}
            className="text-emerald-700 font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {animals.map((animal) => (
            <div
              key={animal.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all p-5 space-y-3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      {animal.tag_id}
                    </span>
                    <h3 className="font-black text-lg text-slate-900 tracking-tight">
                      {animal.name}
                    </h3>
                  </div>
                  {getStatusBadge(animal.health_status)}
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Breed:</span>
                    <span className="font-semibold text-slate-800">{animal.breed}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Age & Gender:</span>
                    <span className="font-semibold text-slate-800">{animal.age_months} Months ({animal.gender})</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Stall Location:</span>
                    <span className="font-semibold text-slate-800 flex items-center">
                      <MapPin className="w-3 h-3 text-slate-400 mr-1" />
                      {animal.location || 'Barn A'}
                    </span>
                  </div>
                </div>

                {animal.notes && (
                  <p className="mt-2.5 text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg line-clamp-2">
                    {animal.notes}
                  </p>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => onSelectAnimalForPassport(animal)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors flex items-center space-x-1"
                >
                  <span>Passport & History</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onScreenAnimal && onScreenAnimal(animal)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors flex items-center space-x-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Screen</span>
                </button>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Modal: Register Cattle Profile */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Register New Cattle</h3>
              <button
                onClick={() => setShowRegisterModal(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-800 rounded-xl border border-rose-200">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ear Tag ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. COW-106"
                    value={formData.tag_id}
                    onChange={(e) => setFormData({ ...formData, tag_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl uppercase font-mono focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cattle Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Nandini"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Breed *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Gir / Holstein / Sahiwal"
                    value={formData.breed}
                    onChange={(e) => setFormData({ ...formData, breed: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Age (Months) *</label>
                  <input
                    type="number"
                    min="1"
                    max="360"
                    required
                    value={formData.age_months}
                    onChange={(e) => setFormData({ ...formData, age_months: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-none"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Health Status</label>
                  <select
                    value={formData.health_status}
                    onChange={(e) => setFormData({ ...formData, health_status: e.target.value })}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-none"
                  >
                    <option value="Healthy">Healthy</option>
                    <option value="Under Observation">Under Observation</option>
                    <option value="Quarantined">Quarantined</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Location</label>
                  <input
                    type="text"
                    placeholder="Shed / Pen"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Caretaker / Vaccination Notes</label>
                <textarea
                  rows="2"
                  placeholder="Vaccination dates, pedigree, health observations..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-200 transition-colors"
                >
                  {formSubmitting ? 'Registering...' : 'Register Cattle'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}

