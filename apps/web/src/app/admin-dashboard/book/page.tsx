'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

export default function BookAppointmentPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    patientId: '',
    doctorId: '',
    startTime: '',
    endTime: '',
    reason: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { router.push('/'); return; }

    const fetchData = async () => {
      try {
        const [patientsRes, doctorsRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/patients`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/doctors`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        setPatients(patientsRes.data.data);
        setDoctors(doctorsRes.data.data);
      } catch (err) {
        console.error('Error fetching data', err);
      }
    };
    fetchData();
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const token = localStorage.getItem('token');

    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/appointments`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess(true);
      setTimeout(() => router.push('/admin-dashboard'), 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to book appointment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Book Appointment</h1>
        
        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>}
        {success && <div className="bg-green-100 text-green-700 p-3 rounded mb-4">Appointment booked! Redirecting...</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold mb-2">Patient</label>
            <select name="patientId" onChange={handleChange} className="w-full px-3 py-2 border rounded" required>
              <option value="">Select Patient</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.user?.firstName} {p.user?.lastName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold mb-2">Doctor</label>
            <select name="doctorId" onChange={handleChange} className="w-full px-3 py-2 border rounded" required>
              <option value="">Select Doctor</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>Dr. {d.user?.firstName} {d.user?.lastName}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold mb-2">Start Time</label>
              <input type="datetime-local" name="startTime" onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
            </div>
            <div>
              <label className="block text-sm font-bold mb-2">End Time</label>
              <input type="datetime-local" name="endTime" onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold mb-2">Reason</label>
            <input type="text" name="reason" onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
          </div>

          <div className="flex gap-4 mt-6">
            <button type="submit" disabled={loading} className="flex-1 bg-blue-600 text-white font-bold py-2 rounded hover:bg-blue-700 disabled:opacity-50">
              {loading ? 'Booking...' : 'Book Appointment'}
            </button>
            <button type="button" onClick={() => router.push('/admin-dashboard')} className="flex-1 bg-gray-300 text-gray-700 font-bold py-2 rounded hover:bg-gray-400">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}