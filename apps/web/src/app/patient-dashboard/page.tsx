'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

interface Appointment {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  reason: string;
  doctor: { user: { firstName: string; lastName: string }; department: { name: string } };
}

export default function PatientDashboard() {
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (!token || !userStr) {
      router.push('/');
      return;
    }

    const parsedUser = JSON.parse(userStr);
    if (parsedUser.role !== 'PATIENT') {
      router.push('/');
      return;
    }

    setUser(parsedUser);
    fetchAppointments(token);
  }, [router]);

  const fetchAppointments = async (token: string) => {
    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/appointments/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAppointments(response.data.data);
    } catch (err: any) {
      setError('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };

  if (loading) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Welcome, {user?.firstName}!</h1>
            <p className="text-gray-600">Your Appointments</p>
          </div>
          <button onClick={handleLogout} className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600">
            Logout
          </button>
        </div>

        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>}

        <div className="grid gap-4">
          {appointments.length === 0 ? (
            <div className="bg-white p-6 rounded-lg shadow text-center text-gray-500">
              No appointments found. Please contact reception to book an appointment.
            </div>
          ) : (
            appointments.map((apt) => (
              <div key={apt.id} className="bg-white p-6 rounded-lg shadow flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">
                    Dr. {apt.doctor.user.firstName} {apt.doctor.user.lastName}
                  </h3>
                  <p className="text-sm text-blue-600 font-semibold">{apt.doctor.department.name}</p>
                  <p className="text-gray-600 mt-2"><strong>Reason:</strong> {apt.reason || 'N/A'}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-800">{new Date(apt.startTime).toLocaleDateString()}</p>
                  <p className="text-gray-600">{new Date(apt.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  <span className={`inline-block mt-2 px-2 py-1 text-xs font-semibold rounded-full ${
                    apt.status === 'SCHEDULED' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {apt.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
