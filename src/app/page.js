'use client'
import { ClockIcon } from '@heroicons/react/24/outline'
import GetStartedButton from '@/app/components/GetStartedButton';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-black font-sans">

      {/* Hero Cards */}
      <section className="py-12 px-4 md:px-16 text-center">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {/* Card 1 */}
          <div className="bg-blue-100 p-6 rounded-lg shadow hover:shadow-lg transition">
            <div className="text-4xl mb-4">⏱️</div>
            <h3 className="text-xl font-semibold mb-2">Attendance Tracking</h3>
            <p className="text-gray-600 mb-4">Lorem ipsum dolor sit amet adipiscing.</p>
            <button className="bg-blue-700 text-white px-4 py-2 rounded">Learn More</button>
          </div>

          {/* Card 2 */}
          <div className="bg-orange-100 p-6 rounded-lg shadow hover:shadow-lg transition">
            <div className="text-4xl mb-4">💵</div>
            <h3 className="text-xl font-semibold mb-2">Salary Calculation</h3>
            <p className="text-gray-600 mb-4">Lorem ipsum dolor sit amet adipiscing.</p>
            <button className="bg-orange-500 text-white px-4 py-2 rounded">Learn More</button>
          </div>

          {/* Card 3 */}
          <div className="bg-yellow-100 p-6 rounded-lg shadow hover:shadow-lg transition">
            <div className="text-4xl mb-4">🤝</div>
            <h3 className="text-xl font-semibold mb-2">Loan Management</h3>
            <p className="text-gray-600 mb-4">Lorem ipsum dolor sit amet adipiscing.</p>
            <button className="bg-yellow-500 text-white px-4 py-2 rounded">Learn More</button>
          </div>
        </div>

        {/* Headline */}
        <h1 className="text-3xl md:text-4xl font-bold mb-4">Streamline Your Labor Management</h1>
        <p className="text-gray-600 max-w-xl mx-auto mb-12">Centralized platform for managing attendance, salary, and loans efficiently.</p>

        {/* Testimony + Key Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <div>
            <h4 className="font-semibold mb-2">Testimony</h4>
            <ul className="text-gray-700">
              <li>👤 Attendance Companies - Destiny</li>
              <li>👤 Attendance Companies - Leading</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-2">Key Features</h4>
            <ul className="text-gray-700">
              <li>⚙️ Econnection - Brand & Marketing</li>
              <li>⚙️ Conaction - Brand & Hosting</li>
            </ul>
          </div>
        </div>

        {/* CTA Button */}
        <GetStartedButton />
      </section>
    </div>
  );
}
