'use client';

import { useState } from 'react';
import axios from 'axios';

export default function FhirDemoPage() {
  const [patientId, setPatientId] = useState('');
  const [fhirData, setFhirData] = useState<any>(null);
  const [error, setError] = useState('');

  const fetchFhirData = async () => {
    setError('');
    setFhirData(null);
    const token = localStorage.getItem('token');

    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/fhir/Patient/${patientId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFhirData(response.data);
    } catch (err: any) {
      setError('Failed to fetch FHIR data. Please check Patient ID.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-3xl mx-auto bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">FHIR Integration Demo</h1>
        
        <div className="flex gap-4 mb-6">
          <input
            type="text"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            placeholder="Enter Patient ID"
            className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button onClick={fetchFhirData} className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">
            Fetch FHIR Data
          </button>
        </div>

        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>}

        {fhirData && (
          <div className="bg-gray-50 p-6 rounded-lg">
            <h2 className="text-lg font-bold text-gray-700 mb-2">FHIR Patient Resource:</h2>
            <pre className="bg-gray-800 text-green-400 p-4 rounded overflow-auto text-sm">
              {JSON.stringify(fhirData, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}