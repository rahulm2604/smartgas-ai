import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, 
  ExternalLink, 
  ShieldCheck, 
  CheckCircle2, 
  Clock, 
  RotateCcw, 
  Flame, 
  Search, 
  PhoneCall, 
  Building2,
  Radio
} from 'lucide-react';
import { api } from '../services/api';
import { LpgBooking } from '../types';

const AGENCIES = [
  {
    name: 'Indane – Indian Oil',
    brand: 'Indane',
    portalUrl: 'https://cx.indianoil.in',
    tollFree: '7718955555',
    color: 'border-orange-500/40 bg-orange-500/10 text-orange-400',
    btnColor: 'bg-orange-600 hover:bg-orange-500',
    description: 'Indian Oil Corporation Ltd. – Indane Refill & Booking'
  },
  {
    name: 'Bharatgas – BPCL',
    brand: 'Bharatgas',
    portalUrl: 'https://ebharatgas.com',
    tollFree: '7715012345',
    color: 'border-amber-500/40 bg-amber-500/10 text-amber-400',
    btnColor: 'bg-amber-600 hover:bg-amber-500',
    description: 'Bharat Petroleum Corporation Ltd. – Online Bharatgas'
  },
  {
    name: 'HP Gas – HPCL',
    brand: 'HP Gas',
    portalUrl: 'https://myhpgas.in',
    tollFree: '9493602222',
    color: 'border-blue-500/40 bg-blue-500/10 text-blue-400',
    btnColor: 'bg-blue-600 hover:bg-blue-500',
    description: 'Hindustan Petroleum Corporation Ltd. – My HP Gas'
  }
];

export const SmartBooking: React.FC = () => {
  const [bookings, setBookings] = useState<LpgBooking[]>([]);
  const [selectedAgency, setSelectedAgency] = useState<string>('Indane – Indian Oil');
  const [customerName, setCustomerName] = useState<string>('Rahul Sharma');
  const [mobileNumber, setMobileNumber] = useState<string>('+91 98765 43210');
  const [consumerNumber, setConsumerNumber] = useState<string>('IND-7845129');
  const [deliveryAddress, setDeliveryAddress] = useState<string>('Flat 402, Green Valley Apts, Sector 14');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadBookings = async () => {
    try {
      const data = await api.getBookings();
      setBookings(data);
    } catch (e) {}
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const currentAgencyObj = AGENCIES.find(a => a.name === selectedAgency) || AGENCIES[0];

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSuccessMessage(null);
    try {
      const res = await api.createBooking({
        customerName,
        mobileNumber,
        consumerNumber,
        agencyName: currentAgencyObj.name,
        deliveryAddress,
        bookingType: 'DEMO'
      });
      setSuccessMessage(`Demo Booking Placed! Booking Ref: #${res.bookingId}`);
      await loadBookings();
    } catch (err: any) {
      alert(err.message || 'Failed to place booking');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRedirect = async (agency: typeof AGENCIES[0]) => {
    try {
      await api.createBooking({
        customerName,
        mobileNumber,
        consumerNumber,
        agencyName: agency.name,
        deliveryAddress,
        bookingType: 'REDIRECTED'
      });
      await loadBookings();
    } catch (e) {}
    window.open(agency.portalUrl, '_blank', 'noopener,noreferrer');
  };

  const filteredBookings = bookings.filter(b => 
    b.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.bookingId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.agencyName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-[#111827] to-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-white">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-400 mb-1">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Smart Gas Booking Portal • Module 5</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Smart LPG Cylinder Booking System
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Streamlined order dispatch for Indane, Bharatgas, and HP Gas. Supports one-click demo bookings and official portal redirection.
          </p>
        </div>
      </div>

      {/* 3 Supported Agency Cards (Section A) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {AGENCIES.map(a => {
          const isSelected = selectedAgency === a.name;
          return (
            <div
              key={a.name}
              onClick={() => setSelectedAgency(a.name)}
              className={`p-5 rounded-3xl border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-slate-900/90 border-emerald-500 ring-2 ring-emerald-500 shadow-xl'
                  : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`px-2.5 py-1 rounded-xl text-xs font-extrabold uppercase ${a.color}`}>
                  {a.brand}
                </span>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    handleRedirect(a);
                  }}
                  className="text-xs text-slate-400 hover:text-cyan-400 flex items-center space-x-1"
                  title="Open Official Agency Platform"
                >
                  <span>Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>

              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                {a.name}
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                {a.description}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center space-x-1">
                  <PhoneCall className="w-3.5 h-3.5 text-emerald-500" />
                  <span>IVR: {a.tollFree}</span>
                </span>
                <span className="font-bold text-emerald-500 text-[11px]">
                  {isSelected ? 'SELECTED' : 'Select'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Booking Form & Compliance Box */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Booking Form (2 cols) */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center space-x-2">
              <ShoppingCart className="w-4 h-4 text-emerald-500" />
              <span>Book Cylinder Refill ({currentAgencyObj.brand})</span>
            </h3>
            <p className="text-xs text-slate-500">
              Fill consumer particulars for domestic dispatch
            </p>
          </div>

          {successMessage && (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center justify-between animate-in fade-in">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
              <button
                onClick={() => setSuccessMessage(null)}
                className="text-xs underline text-emerald-300"
              >
                Dismiss
              </button>
            </div>
          )}

          <form onSubmit={handleBookingSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  Customer Full Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  Registered Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  value={mobileNumber}
                  onChange={e => setMobileNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  LPG Consumer Number
                </label>
                <input
                  type="text"
                  required
                  value={consumerNumber}
                  onChange={e => setConsumerNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  LPG Distributor Agency
                </label>
                <select
                  value={selectedAgency}
                  onChange={e => setSelectedAgency(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-bold"
                >
                  {AGENCIES.map(a => (
                    <option key={a.name} value={a.name}>{a.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Delivery Address
              </label>
              <textarea
                rows={2}
                required
                value={deliveryAddress}
                onChange={e => setDeliveryAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:flex-1 py-3 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-950/40 transition active:scale-95 disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <Flame className="w-4 h-4" />
                <span>BOOK CYLINDER NOW (DEMO)</span>
              </button>

              <button
                type="button"
                onClick={() => handleRedirect(currentAgencyObj)}
                className="w-full sm:w-auto py-3 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-cyan-400 border border-cyan-500/30 font-bold text-xs transition flex items-center justify-center space-x-1.5"
              >
                <span>Continue to Official Agency Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>

        {/* Security & Regulatory Notes */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Booking Safety & Privacy Notice</span>
              </h3>
              <p className="text-[11px] text-slate-500">Security compliance standard</p>
            </div>

            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 mt-4 leading-relaxed">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="font-bold text-slate-900 dark:text-white block mb-0.5">
                  1. Zero Financial Credential Requirement
                </span>
                <p className="text-[11px] text-slate-500">
                  SmartGas AI never requests OTPs, passwords, CVVs, or debit/credit card credentials.
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="font-bold text-slate-900 dark:text-white block mb-0.5">
                  2. Demo vs Real Orders
                </span>
                <p className="text-[11px] text-slate-500">
                  Demo bookings store persistently in local SQLite for academic evaluation. For real delivery, use the official portal button.
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="font-bold text-slate-900 dark:text-white block mb-0.5">
                  3. Subsidized Refill Allotment
                </span>
                <p className="text-[11px] text-slate-500">
                  Govt standard domestic allocation: Up to 12 cylinders/year with registered Aadhaar/DBTL linkage.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-500 text-center">
            Local SQLite Table: <code>lpg_bookings</code>
          </div>
        </div>
      </div>

      {/* Booking History Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800 gap-3">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center space-x-2">
              <Clock className="w-4 h-4 text-emerald-500" />
              <span>LPG Refill Booking History & Audit Log</span>
            </h3>
            <p className="text-xs text-slate-500">
              Records saved in SQLite database table <code>lpg_bookings</code>
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search bookings..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              onClick={loadBookings}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
                <th className="pb-3 px-3">Booking ID</th>
                <th className="pb-3 px-3">Agency Name</th>
                <th className="pb-3 px-3">Booking Date</th>
                <th className="pb-3 px-3">Customer Phone</th>
                <th className="pb-3 px-3">Cylinder Status</th>
                <th className="pb-3 px-3">Payment</th>
                <th className="pb-3 px-3">Delivery Status</th>
                <th className="pb-3 px-3">Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono text-[11px]">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-slate-500 font-sans">
                    No booking records found.
                  </td>
                </tr>
              ) : (
                filteredBookings.map(b => (
                  <tr key={b.bookingId} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                    <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                      #{b.bookingId}
                    </td>
                    <td className="py-3 px-3 font-sans text-slate-300">
                      {b.agencyName}
                    </td>
                    <td className="py-3 px-3 text-slate-400">
                      {new Date(b.bookingDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 text-slate-300">
                      {b.mobileNumber}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                        {b.cylinderStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-sans text-slate-400">
                      {b.paymentStatus}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        {b.deliveryStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        b.bookingType === 'DEMO' ? 'bg-amber-500/20 text-amber-400' : 'bg-blue-500/20 text-blue-400'
                      }`}>
                        {b.bookingType}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
