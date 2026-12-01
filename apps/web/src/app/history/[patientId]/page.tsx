'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';

function PatientHistoryContent() {
  const params = useParams();
  const router = useRouter();
  const patientId = params.patientId as string;

  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Lab Test State
  const [selectedEncounter, setSelectedEncounter] = useState<string | null>(null);
  const [testName, setTestName] = useState('');
  const [labLoading, setLabLoading] = useState(false);
  const [labMessage, setLabMessage] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/');
      return;
    }

    fetchHistory(token);
  }, [patientId, router]);

  const fetchHistory = async (token: string) => {
    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/patients/${patientId}/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHistory(response.data.data);
    } catch (err: any) {
      setError('Failed to load patient history');
    } finally {
      setLoading(false);
    }
  };

  const handleOrderLabTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEncounter) return;

    setLabLoading(true);
    setLabMessage('');
    const token = localStorage.getItem('token');

    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/lab-orders`, {
        encounterId: selectedEncounter,
        testName: testName,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLabMessage('Lab test ordered successfully!');
      setTestName('');
      setSelectedEncounter(null);
    } catch (err: any) {
      setLabMessage(err.response?.data?.message || 'Failed to order lab test');
    } finally {
      setLabLoading(false);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading History...</div>;

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-3xl mx-auto">
        <button onClick={() => router.back()} className="mb-4 text-blue-600 hover:underline font-semibold">
          &larr; Back to Dashboard
        </button>
        
        <h1 className="text-3xl font-bold text-gray-800 mb-6">Patient Medical History</h1>
        
        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>}
        {labMessage && <div className="bg-blue-100 text-blue-700 p-3 rounded mb-4">{labMessage}</div>}

        <div className="space-y-6">
          {history.length === 0 ? (
            <div className="bg-white p-6 rounded-lg shadow text-center text-gray-500">
              No medical history found for this patient.
            </div>
          ) : (
            history.map((encounter) => (
              <div key={encounter.id} className="bg-white p-6 rounded-lg shadow border-l-4 border-blue-500">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-sm text-gray-500">{new Date(encounter.createdAt).toLocaleString()}</p>
                    <p className="font-semibold text-gray-700">Dr. {encounter.doctor.user.firstName} {encounter.doctor.user.lastName}</p>
                  </div>
                </div>
                
                <div className="bg-gray-50 p-4 rounded mb-4">
                  <h4 className="font-bold text-gray-700 text-sm mb-1">Clinical Notes</h4>
                  <p className="text-gray-800">{encounter.notes}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <h4 className="font-bold text-gray-700 text-sm mb-2">Diagnoses</h4>
                    <ul className="list-disc list-inside text-gray-800">
                      {encounter.diagnoses.map((diag: any) => (
                        <li key={diag.id}><strong>{diag.icdCode}</strong> - {diag.description}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-700 text-sm mb-2">Prescriptions</h4>
                    <ul className="list-disc list-inside text-gray-800">
                      {encounter.prescriptions.map((presc: any) => (
                        <li key={presc.id}>
                          <strong>{presc.medication}</strong> {presc.dosage} - {presc.frequency} for {presc.duration}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Lab Test Order Section */}
                <div className="border-t pt-4 mt-4">
                  {selectedEncounter === encounter.id ? (
                    <form onSubmit={handleOrderLabTest} className="flex gap-2">
                      <input
                        type="text"
                        value={testName}
                        onChange={(e) => setTestName(e.target.value)}
                        placeholder="Enter test name (e.g. Blood Test)"
                        className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                      <button type="submit" disabled={labLoading} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50">
                        {labLoading ? 'Ordering...' : 'Submit'}
                      </button>
                      <button type="button" onClick={() => setSelectedEncounter(null)} className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400">
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <button 
                      onClick={() => setSelectedEncounter(encounter.id)}
                      className="text-sm text-blue-600 hover:underline font-semibold"
                    >
                      + Order Lab Test
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function PatientHistoryPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading History...</div>}>
      <PatientHistoryContent />
    </Suspense>
  );
}