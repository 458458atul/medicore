'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

interface LabOrder {
  id: string;
  testName: string;
  status: string;
  orderedAt: string;
  encounter: {
    patient: { user: { firstName: string; lastName: string } };
    doctor: { user: { firstName: string; lastName: string } };
  };
  results: any[];
}

export default function LabDashboard() {
  const router = useRouter();
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [user, setUser] = useState<any>(null);

  // Form state for result entry
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState('');
  const [referenceRange, setReferenceRange] = useState('');
  const [isAbnormal, setIsAbnormal] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (!token || !userStr) {
      router.push('/');
      return;
    }

    const parsedUser = JSON.parse(userStr);
    if (parsedUser.role !== 'LAB_TECHNICIAN') {
      router.push('/');
      return;
    }

    setUser(parsedUser);
    fetchOrders(token);
  }, [router]);

  const fetchOrders = async (token: string) => {
    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/lab-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data.data);
    } catch (err: any) {
      setError('Failed to load lab orders');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    setSubmitLoading(true);
    const token = localStorage.getItem('token');

    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/lab-results`, {
        labOrderId: selectedOrder,
        value,
        unit,
        referenceRange,
        isAbnormal,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Refresh orders
      fetchOrders(token!);
      setSelectedOrder(null);
      setValue('');
      setUnit('');
      setReferenceRange('');
      setIsAbnormal(false);
      alert('Result submitted successfully!');
    } catch (err: any) {
      alert('Failed to submit result');
    } finally {
      setSubmitLoading(false);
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
            <p className="text-gray-600">Laboratory Dashboard</p>
          </div>
          <button onClick={handleLogout} className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600">
            Logout
          </button>
        </div>

        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>}

        <div className="grid gap-4">
          {orders.length === 0 ? (
            <div className="bg-white p-6 rounded-lg shadow text-center text-gray-500">
              No lab orders found.
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="bg-white p-6 rounded-lg shadow border-l-4 border-yellow-500">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">{order.testName}</h3>
                    <p className="text-sm text-gray-600">Patient: {order.encounter.patient.user.firstName} {order.encounter.patient.user.lastName}</p>
                    <p className="text-sm text-gray-600">Ordered by: Dr. {order.encounter.doctor.user.firstName} {order.encounter.doctor.user.lastName}</p>
                  </div>
                  <div>
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                      order.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                </div>

                {order.status === 'PENDING' && (
                  <div>
                    {selectedOrder === order.id ? (
                      <form onSubmit={handleSubmitResult} className="mt-4 bg-gray-50 p-4 rounded">
                        <div className="grid grid-cols-3 gap-4 mb-4">
                          <input type="text" placeholder="Value" value={value} onChange={(e) => setValue(e.target.value)} className="px-3 py-2 border rounded" required />
                          <input type="text" placeholder="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} className="px-3 py-2 border rounded" required />
                          <input type="text" placeholder="Ref Range" value={referenceRange} onChange={(e) => setReferenceRange(e.target.value)} className="px-3 py-2 border rounded" required />
                        </div>
                        <div className="flex items-center gap-2 mb-4">
                          <input type="checkbox" checked={isAbnormal} onChange={(e) => setIsAbnormal(e.target.checked)} />
                          <label className="text-sm text-red-600 font-semibold">Mark as Abnormal</label>
                        </div>
                        <div className="flex gap-2">
                          <button type="submit" disabled={submitLoading} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50">
                            {submitLoading ? 'Saving...' : 'Save Result'}
                          </button>
                          <button type="button" onClick={() => setSelectedOrder(null)} className="bg-gray-300 px-4 py-2 rounded hover:bg-gray-400">Cancel</button>
                        </div>
                      </form>
                    ) : (
                      <button 
                        onClick={() => setSelectedOrder(order.id)}
                        className="mt-2 text-sm bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                      >
                        Enter Result
                      </button>
                    )}
                  </div>
                )}

                {order.results && order.results.length > 0 && (
                  <div className="mt-4 bg-gray-50 p-4 rounded">
                    <h4 className="font-bold text-sm text-gray-700 mb-2">Result:</h4>
                    <p className="text-gray-800">{order.results[0].value} {order.results[0].unit} (Ref: {order.results[0].referenceRange})</p>
                    {order.results[0].isAbnormal && <p className="text-red-600 text-sm font-bold mt-1">Status: Abnormal</p>}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}