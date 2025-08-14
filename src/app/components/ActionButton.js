'use client';
import React from 'react';


export default function ActionButton({ label, onClick }) {
  return (
    <button onClick={onClick} className="bg-blue-600 text-white py-3 px-4 rounded-lg shadow hover:bg-blue-700">
      {label}
    </button>
  );
}