import React, { useState } from 'react';
import { ShoppingCart, ExternalLink, ShieldCheck, X, CheckCircle2, Flame, AlertCircle } from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { api } from '../services/api';

const AGENCIES = [
  {
    name: 'Indane – Indian Oil',
    code: 'INDANE',
    portalUrl: 'https://cx.indianoil.in',
    tollFree: '7718955555',
    color: 'from-orange-500 to-amber-600',
    description: 'Indian Oil Corporation Ltd. Domestic LPG'
  },
  {
    name: 'Bharatgas – BPCL',
    code: 'BHARATGAS',
    portalUrl: 'https://ebharatgas.com',
    tollFree: '7715012345',
    color: 'from-yellow-500 to-amber-500',
    description: 'Bharat Petroleum Corporation Ltd. LPG'
  },
  {
    name: 'HP Gas – HPCL',
    code: 'HPGAS',
    portalUrl: 'https://myhpgas.in',
    tollFree: '9493602222',
    color: 'from-blue-600 to-indigo-600',
    description: 'Hindustan Petroleum Corporation Ltd. LPG'
  }
];

export const LpgBookingModal: React.FC = () => {
  const { 
    isBookingModalOpen, 
    closeBookingModal, 
    selectedAgency, 
    setSelectedAgency 
  } = useSimulation();

  const [customerName, setCustomerName] = useState<string>('Rahul Sharma');
  const [mobileNumber, setMobileNumber] = useState<string>('+91 98765 43210');
  const [consumerNumber, setConsumerNumber] = useState<string>('IND-7845129');
  const [deliveryAddress, setDeliveryAddress] = useState<string>('Flat 402, Green Valley Apts, Sector 14');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [bookingSuccess, setBookingSuccess] = useState<any | null>(null);

  if (!isBookingModalOpen) return null;

  const currentAgency = AGENCIES.find(a => a.name === selectedAgency) || AGENCIES[0];

  const handleDemoBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await api.createBooking({
        customerName,
        mobileNumber,
        consumerNumber,
        agencyName: currentAgency.name,
        deliveryAddress,
        bookingType: 'DEMO'
      });
      setBookingSuccess(res);
    } catch (err: any) {
      alert(err.message || 'Failed to submit demo booking');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRedirectToAgency = async () => {
    try {
      await api.createBooking({
        customerName,
        mobileNumber,
        consumerNumber,
        agencyName: currentAgency.name,
        deliveryAddress,
        bookingType: 'REDIRECTED'
      });
    } catch (e) {}
    window.open(currentAgency.portalUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="relative w-full max-w-xl rounded-3xl bg-[#111827] border border-slate-700 shadow-2xl p-6 sm:p-8 text-white max-h-[90vh] overflow-y-auto">
        <button
          onClick={() => {
            setBookingSuccess(null);
            closeBookingModal();
          }}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-3 mb-5">
          <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white">Smart LPG Cylinder Booking</h2>
            <p className="text-xs text-slate-400">Order refill from authorized domestic distributors</p>
          </div>
        </div>

        {bookingSuccess ? (
          <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-4 animate-in fade-in">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                DEMO BOOKING CONFIRMED
              </span>
              <h3 className="text-xl font-black text-white mt-2">
                Booking ID: {bookingSuccess.bookingId}
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Refill request logged in SQLite audit records for <b>{bookingSuccess.agencyName}</b>.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-left space-y-1.5 text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-500">Consumer:</span>
                <span className="font-semibold text-white">{consumerNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <span className="font-semibold text-white">{customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <span className="font-semibold text-emerald-400">{bookingSuccess.cylinderStatus}</span>
              </div>
            </div>

            <button
              onClick={() => {
                setBookingSuccess(null);
                closeBookingModal();
              }}
              className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
            >
              Done & Return
            </button>
          </div>
        ) : (
          <form onSubmit={handleDemoBooking} className="space-y-4 text-xs">
            {/* Agency Selection Tabs */}
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                Select LPG Agency:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {AGENCIES.map(a => {
                  const isSel = selectedAgency === a.name;
                  return (
                    <button
                      key={a.name}
                      type="button"
                      onClick={() => setSelectedAgency(a.name)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        isSel
                          ? 'bg-slate-800 border-emerald-500 text-white ring-1 ring-emerald-500'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="font-extrabold text-xs text-white">{a.code}</div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">{a.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Agency Info Box */}
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold">Active Agency:</span>
                <div className="font-bold text-white text-sm">{currentAgency.name}</div>
                <div className="text-[11px] text-slate-400">IVR / SMS Booking: {currentAgency.tollFree}</div>
              </div>
              <button
                type="button"
                onClick={handleRedirectToAgency}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-cyan-500/30 flex items-center space-x-1.5 font-semibold text-[11px] transition"
              >
                <span>Official Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Customer Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Customer Full Name</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-emerald-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Registered Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={mobileNumber}
                  onChange={e => setMobileNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-emerald-500 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">LPG Consumer ID / Number</label>
              <input
                type="text"
                required
                value={consumerNumber}
                onChange={e => setConsumerNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-emerald-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">Delivery Address</label>
              <textarea
                rows={2}
                required
                value={deliveryAddress}
                onChange={e => setDeliveryAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-emerald-500 text-xs resize-none"
              />
            </div>

            {/* Safety & Compliance Disclaimer (Requirement from prompt) */}
            <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-[11px] text-cyan-300 leading-relaxed">
              🔒 <b>Privacy Notice:</b> This project simulation never requests passwords, OTPs, or financial card details. Demo bookings log locally to your SQLite database for project presentation.
            </div>

            {/* Submit Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:flex-1 py-3 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold tracking-wide uppercase shadow-lg shadow-emerald-950/40 flex items-center justify-center space-x-2 transition active:scale-95 disabled:opacity-50"
              >
                <Flame className="w-4 h-4" />
                <span>{isSubmitting ? 'SAVING...' : 'BOOK CYLINDER NOW (DEMO)'}</span>
              </button>

              <button
                type="button"
                onClick={handleRedirectToAgency}
                className="w-full sm:w-auto py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 font-semibold transition flex items-center justify-center space-x-1.5"
              >
                <span>Agency Platform</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
