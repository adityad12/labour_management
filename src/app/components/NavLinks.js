
'use client';

import React from 'react';
import Link from "next/link";

export default function NavLinks() {
  return (
    <>
      <Link href="/dashboard" className="hover:text-blue-600 text-black">Dashboard</Link>
      <Link href="/workers" className="hover:text-blue-600 text-black">Workers</Link>
      <Link href="/attendance" className="hover:text-blue-600 text-black">Attendance</Link>
      <Link href="/ledger" className="hover:text-blue-600 text-black">Ledger</Link>
      <Link href="/payouts" className="hover:text-blue-600 text-black">Payouts</Link>
      <Link href="/archive" className="hover:text-blue-600 text-black">Archive</Link>
    </>
  );
}