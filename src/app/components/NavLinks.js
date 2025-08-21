
'use client';

import React from 'react';
import Link from "next/link";

export default function NavLinks() {
  return (
    <>
      <Link href="/dashboard" className="hover:text-blue-600 text-lg text-black">Dashboard</Link>
      <Link href="/workers" className="hover:text-blue-600 text-lg text-black">Workers</Link>
      <Link href="/attendance" className="hover:text-blue-600 text-lg text-black">Attendance</Link>
      <Link href="/payouts" className="hover:text-blue-600 text-lg text-black">Payouts</Link>
      <Link href="/borrow" className="hover:text-blue-600 text-lg text-black">Borrow</Link>
      <Link href="/ledger" className="hover:text-blue-600 text-lg text-black">Ledger</Link>
    </>
  );
}