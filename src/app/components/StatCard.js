'use client'
import React from 'react';

export default function StatCard({ title, value, color }) {
  return (
    <div className={`p-4 rounded-lg shadow ${color}`}>
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}