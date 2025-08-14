'use client';
import { useState } from 'react';

export default function AttendancePage() {
  const [workers, setWorkers] = useState([]);
  const [name, setName] = useState('');
  const [attendance, setAttendance] = useState({}); // {workerName: true/false}

  const addWorker = () => {
    if (!name.trim()) return;
    setWorkers([...workers, name.trim()]);
    setName('');
  };

  const markAttendance = (worker) => {
    setAttendance({
      ...attendance,
      [worker]: !attendance[worker], // Toggle attendance
    });
  };

  return (
    <div className="max-w-xl border border-black rounded p-5 mx-auto">
      <h1 className="text-2xl text-black font-bold mb-4">Attendance</h1>

      <div className="flex space-x-2 mb-4">
        <input
          type="text"
          className="border border-black placeholder-black rounded p-2 flex-1"
          placeholder="Enter worker name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          className="bg-blue-500 text-black px-4 py-2 rounded"
          onClick={addWorker}
        >
          Add Worker
        </button>
      </div>

      <table className="w-full border mt-4">
        <thead>
          <tr className="bg-gray-200">
            <th className="p-2 text-black border">Name</th>
            <th className="p-2 text-black border">Present</th>
          </tr>
        </thead>
        <tbody>
          {workers.map((worker, index) => (
            <tr key={index}>
              <td className="p-2 border">{worker}</td>
              <td className="p-2 border text-center">
                <button
                  onClick={() => markAttendance(worker)}
                  className={`px-3 py-1 rounded ${
                    attendance[worker] ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                  }`}
                >
                  {attendance[worker] ? 'Present' : 'Absent'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
