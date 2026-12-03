'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

export default function AddDoctorPage() {
  const router = useRouter();
  const [departments, setDepartments] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    departmentId: '',
    licenseNumber: '',
    specialty: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (!token || !userStr) { router.push('/'); return; }

    // Fetch departments from API
    axios.get(`${process.env.NEXT_PUBLIC_API_URL}/departments`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => {
      setDepartments(res.data.data);
    }).catch(err => {
      console.error('Error fetching departments', err);
    });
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
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/doctors/register`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess(true);
      setTimeout(() => router.push('/admin-dashboard'), 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to register doctor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Register New Doctor</h1>
        
        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>}
        {success && <div className="bg-green-100 text-green-700 p-3 rounded mb-4">Doctor registered successfully! Redirecting...</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold mb-2">First Name</label>
              <input type="text" name="firstName" onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
            </div>
            <div>
              <label className="block text-sm font-bold mb-2">Last Name</label>
              <input type="text" name="lastName" onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold mb-2">Email</label>
            <input type="email" name="email" onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
          </div>
          <div>
            <label className="block text-sm font-bold mb-2">Password</label>
            <input type="password" name="password" onChange={handleChange} className="w-full px-3 py-2 border rounded" required minLength={6} />
          </div>
          <div>
            <label className="block text-sm font-bold mb-2">Department</label>
            <select name="departmentId" onChange={handleChange} className="w-full px-3 py-2 border rounded" required>
              <option value="">Select Department</option>
              {departments.map((dept: any) => (
                <option key={dept.id} value={dept.id}>{dept.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold mb-2">License Number</label>
            <input type="text" name="licenseNumber" onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
          </div>
          <div>
            <label className="block text-sm font-bold mb-2">Specialty</label>
            <input type="text" name="specialty" onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
          </div>
          
          <div className="flex gap-4 mt-6">
            <button type="submit" disabled={loading} className="flex-1 bg-blue-600 text-white font-bold py-2 rounded hover:bg-blue-700 disabled:opacity-50">
              {loading ? 'Registering...' : 'Register Doctor'}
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