/**
 * HerdShield Frontend API Client
 * Interfaces with FastAPI backend at /api
 */

const API_BASE = '/api';

async function handleResponse(response) {
  if (!response.ok) {
    let errorDetail = `HTTP Error ${response.status}: ${response.statusText}`;
    try {
      const data = await response.json();
      if (data && data.detail) {
        errorDetail = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
      }
    } catch (e) {
      // Body not JSON
    }
    throw new Error(errorDetail);
  }
  return response.json();
}

export const api = {
  // System Health & Model Readiness
  async getHealth() {
    const res = await fetch(`${API_BASE}/health`);
    return handleResponse(res);
  },

  // Animals Registry
  async getAnimals(search = '', status = '') {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (status) params.append('status', status);
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE}/animals${query}`);
    return handleResponse(res);
  },

  async getAnimal(tagOrId) {
    const res = await fetch(`${API_BASE}/animals/${encodeURIComponent(tagOrId)}`);
    return handleResponse(res);
  },

  async createAnimal(animalData) {
    const res = await fetch(`${API_BASE}/animals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(animalData),
    });
    return handleResponse(res);
  },

  async updateAnimal(tagOrId, updateData) {
    const res = await fetch(`${API_BASE}/animals/${encodeURIComponent(tagOrId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData),
    });
    return handleResponse(res);
  },

  async getAnimalHistory(tagOrId) {
    const res = await fetch(`${API_BASE}/animals/${encodeURIComponent(tagOrId)}/history`);
    return handleResponse(res);
  },

  // AI Screening
  async predictScreening(formData) {
    // formData contains 'file' (Blob/File) and 'tag_id' or 'animal_id'
    const res = await fetch(`${API_BASE}/predict`, {
      method: 'POST',
      body: formData,
    });
    return handleResponse(res);
  },

  async getScreenings(decision = '', limit = 50) {
    const params = new URLSearchParams();
    if (decision) params.append('decision', decision);
    if (limit) params.append('limit', limit);
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE}/screenings${query}`);
    return handleResponse(res);
  },

  // Veterinary Reviews
  async getReferredCases(includeReviewed = false) {
    const res = await fetch(`${API_BASE}/reviews/referred?include_reviewed=${includeReviewed}`);
    return handleResponse(res);
  },

  async submitVetReview(reviewData) {
    const res = await fetch(`${API_BASE}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reviewData),
    });
    return handleResponse(res);
  },
};

