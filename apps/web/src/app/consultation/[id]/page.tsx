'use client';

import { useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';

function ConsultationContent() {
  const params = useParams();
  const router = useRouter();
  const appointmentId = params.id as string;

  const [notes, setNotes] = useState('');
  const [icdCode, setIcdCode] = useState('');
  const [description, setDescription] = useState('');
  const [medication, setMedication] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [duration, setDuration] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const token = localStorage.getItem('token');

    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/encounters`, {
        appointmentId,
        notes,
        diagnosis: { icdCode, description },
        prescription: { medication, dosage, frequency, duration },
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setSuccess(true);
      setTimeout(() => router.push('/doctor-dashboard'), 2000);
    } catch (err: any) {
      if (err.response && err.response.data) {
        setError(err.response.data.message || 'Failed to save encounter');
      } else {
        setError('Network error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Patient Consultation</h1>
        
        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">{error}</div>}
        {success && <div className="bg-green-100 text-green-700 p-3 rounded mb-4 text-sm">Encounter saved successfully! Redirecting...</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Clinical Notes</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" rows={3} required />
          </div>

          <div className="border-t pt-4 mt-4">
            <h2 className="text-lg font-bold text-gray-700 mb-2">Diagnosis</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 text-sm font-bold mb-2">ICD-10 Code</label>
                <input type="text" value={icdCode} onChange={(e) => setIcdCode(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g. I10" required />
              </div>
              <div>
                <label className="block text-gray-700 text-sm font-bold mb-2">Description</label>
                <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g. Essential Hypertension" required />
              </div>
            </div>
          </div>

          <div className="border-t pt-4 mt-4">
            <h2 className="text-lg font-bold text-gray-700 mb-2">Prescription</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 text-sm font-bold mb-2">Medication</label>
                <input type="text" value={medication} onChange={(e) => setMedication(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g. Amlodipine" required />
              </div>
              <div>
                <label className="block text-gray-700 text-sm font-bold mb-2">Dosage</label>
                <input type="text" value={dosage} onChange={(e) => setDosage(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g. 5mg" required />
              </div>
              <div>
                <label className="block text-gray-700 text-sm font-bold mb-2">Frequency</label>
                <input type="text" value={frequency} onChange={(e) => setFrequency(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g. Once daily" required />
              </div>
              <div>
                <label className="block text-gray-700 text-sm font-bold mb-2">Duration</label>
                <input type="text" value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g. 30 days" required />
              </div>
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-200 disabled:opacity-50 mt-6">
            {loading ? 'Saving...' : 'Save Encounter & Prescription'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ConsultationPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
      <ConsultationContent />
    </Suspense>
  );
}