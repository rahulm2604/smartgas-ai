import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  Droplets, 
  Thermometer, 
  AlertTriangle, 
  Plus, 
  Trash2, 
  Edit3, 
  RotateCcw, 
  ShieldCheck, 
  CheckCircle2, 
  Play, 
  Zap, 
  Radio, 
  Eye, 
  Home
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { HouseRoom } from '../types';
import { api } from '../services/api';

export const FireSafety: React.FC = () => {
  const { 
    telemetry, 
    triggerRoomFire, 
    setRoomTemp, 
    setRoomFlame, 
    resetRoom, 
    resetAllRooms, 
    addRoom, 
    updateRoomName, 
    deleteRoom 
  } = useSimulation();

  const rooms: HouseRoom[] = telemetry?.rooms || [];
  const fireEmergency = telemetry?.fireEmergency || {
    isEmergency: false,
    affectedRooms: [],
    activeSprinklerCount: 0,
    message: null
  };

  const [selectedRoomId, setSelectedRoomId] = useState<number>(rooms[1]?.roomId || 2); // defaults to Kitchen (id 2)
  const [newRoomName, setNewRoomName] = useState<string>('');
  const [isAddingRoom, setIsAddingRoom] = useState<boolean>(false);
  const [editingRoomId, setEditingRoomId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState<string>('');
  const [tempAdjustValue, setTempAdjustValue] = useState<number>(75);

  const selectedRoom = rooms.find(r => r.roomId === selectedRoomId) || rooms[0];

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    await addRoom(newRoomName.trim());
    setNewRoomName('');
    setIsAddingRoom(false);
  };

  const handleSaveRoomName = async (roomId: number) => {
    if (!editingName.trim()) return;
    await updateRoomName(roomId, editingName.trim());
    setEditingRoomId(null);
  };

  // ----------------------------------------------------
  // TEST SCENARIOS (MODULE 2 SECTION J)
  // ----------------------------------------------------
  const runTestScenario = async (testNumber: number) => {
    const kitchen = rooms.find(r => r.roomName.toLowerCase().includes('kitchen'));
    const bedroom1 = rooms.find(r => r.roomName.toLowerCase().includes('bedroom 1'));
    const livingRoom = rooms.find(r => r.roomName.toLowerCase().includes('living'));

    switch (testNumber) {
      case 1: // TEST 1: Kitchen fire detected -> Only Kitchen sprinkler ON
        await resetAllRooms();
        if (kitchen) await triggerRoomFire(kitchen.roomId);
        break;

      case 2: // TEST 2: Bedroom 1 fire detected -> Only Bedroom 1 sprinkler ON
        await resetAllRooms();
        if (bedroom1) await triggerRoomFire(bedroom1.roomId);
        break;

      case 3: // TEST 3: Kitchen and Living Room fire detected -> Both sprinklers ON
        await resetAllRooms();
        if (kitchen) await triggerRoomFire(kitchen.roomId);
        if (livingRoom) await triggerRoomFire(livingRoom.roomId);
        break;

      case 4: // TEST 4: Reset Kitchen fire -> Kitchen sprinkler OFF, other rooms unchanged
        if (kitchen) await resetRoom(kitchen.roomId);
        break;

      case 5: // TEST 5: No fire in any room -> All sprinklers OFF
        await resetAllRooms();
        break;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-[#111827] to-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-white">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-rose-400 mb-1">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Whole-House Connected Fire Network • Module 2</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Intelligent Fire Detection & Sprinkler System
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Independent localized room-by-room fire suppression. Only the affected room sprinkler activates—never flooding unaffected living spaces.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsAddingRoom(true)}
            className="py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs tracking-wider uppercase transition active:scale-95 flex items-center space-x-1.5 shadow-lg shadow-emerald-950/40"
          >
            <Plus className="w-4 h-4" />
            <span>Add Room</span>
          </button>

          <button
            onClick={() => resetAllRooms()}
            className="py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-semibold text-xs transition active:scale-95 flex items-center space-x-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset All Rooms</span>
          </button>
        </div>
      </div>

      {/* Whole-House Emergency Notification Banner (Section E & F) */}
      {fireEmergency.isEmergency && (
        <div className="p-5 rounded-3xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white shadow-xl glow-rose animate-pulse flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="p-3.5 rounded-2xl bg-black/30 backdrop-blur-sm">
              <Flame className="w-8 h-8 animate-bounce text-amber-300" />
            </div>
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-black/40 text-amber-300 border border-amber-300/40">
                WHOLE-HOUSE FIRE ALERT ACTIVE
              </span>
              <h2 className="text-2xl font-black tracking-tight mt-1">
                {fireEmergency.message || 'FIRE DETECTED IN FACILITY'}
              </h2>
              <p className="text-xs text-red-100 mt-0.5">
                Simulated Main Electrical Power status switched <b>OFF</b>. Independent sprinklers active in: <b>{fireEmergency.affectedRooms.join(', ')}</b>.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <span className="px-3.5 py-2 rounded-xl bg-black/40 text-xs font-mono font-bold border border-white/20">
              Active Sprinklers: {fireEmergency.activeSprinklerCount}
            </span>
            <button
              onClick={() => resetAllRooms()}
              className="py-2.5 px-4 rounded-xl bg-white text-red-700 hover:bg-slate-100 font-extrabold text-xs transition active:scale-95 shadow-md"
            >
              Extinguish & Reset
            </button>
          </div>
        </div>
      )}

      {/* Add Room Modal / Input Form */}
      {isAddingRoom && (
        <form onSubmit={handleCreateRoom} className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-emerald-500/40 flex items-center gap-3">
          <Home className="w-5 h-5 text-emerald-500" />
          <input
            type="text"
            required
            placeholder="Enter Room Name (e.g. Master Bedroom, Attic, Garage)..."
            value={newRoomName}
            onChange={e => setNewRoomName(e.target.value)}
            className="flex-1 px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
          >
            Save Room
          </button>
          <button
            type="button"
            onClick={() => setIsAddingRoom(false)}
            className="py-2 px-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs"
          >
            Cancel
          </button>
        </form>
      )}

      {/* House Floor Plan Dashboard: Room Cards (Section F) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
            <Home className="w-4 h-4 text-emerald-500" />
            <span>Interactive House Floor Plan Monitoring</span>
          </h2>
          <span className="text-xs text-slate-500">
            Total Connected Rooms: <b>{rooms.length}</b>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {rooms.map(room => {
            const isFire = room.fireStatus === 'FIRE EMERGENCY' || room.fireStatus === 'FIRE WARNING';
            const isHighTemp = room.fireStatus === 'HIGH TEMPERATURE';
            const isSprinklerOn = room.sprinklerStatus === 'ON';
            const isFlameDetected = room.flameDetectionStatus === 'DETECTED';
            const isSelected = selectedRoomId === room.roomId;

            // Card border & glow indicator
            const cardTheme = isFire
              ? 'border-red-500 bg-red-950/20 ring-2 ring-red-500 shadow-xl shadow-red-950/30'
              : isHighTemp
                ? 'border-amber-500 bg-amber-950/20 ring-1 ring-amber-500'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]';

            return (
              <div
                key={room.roomId}
                onClick={() => setSelectedRoomId(room.roomId)}
                className={`p-5 rounded-3xl border transition-all duration-300 relative overflow-hidden cursor-pointer ${cardTheme} ${
                  isSelected ? 'ring-2 ring-emerald-500' : ''
                }`}
              >
                {/* Simulated Water Spray Animation ONLY inside affected room (Section F) */}
                {isSprinklerOn && (
                  <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden bg-cyan-500/10 backdrop-blur-[1px]">
                    <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center space-x-1 text-cyan-400 font-mono text-[10px] font-bold bg-cyan-950/80 px-2 py-0.5 rounded-full border border-cyan-400/30">
                      <Droplets className="w-3 h-3 animate-bounce" />
                      <span>SPRINKLER ACTIVE</span>
                    </div>

                    {/* Water droplets cascading downwards */}
                    <div className="w-full h-full flex justify-around opacity-75">
                      <span className="w-0.5 h-6 bg-cyan-400 rounded-full animate-ping duration-700" style={{ animationDelay: '0.1s' }} />
                      <span className="w-0.5 h-8 bg-cyan-300 rounded-full animate-ping duration-500" style={{ animationDelay: '0.3s' }} />
                      <span className="w-0.5 h-5 bg-cyan-400 rounded-full animate-ping duration-700" style={{ animationDelay: '0.2s' }} />
                      <span className="w-0.5 h-7 bg-cyan-300 rounded-full animate-ping duration-600" style={{ animationDelay: '0.4s' }} />
                      <span className="w-0.5 h-6 bg-cyan-400 rounded-full animate-ping duration-500" style={{ animationDelay: '0.15s' }} />
                    </div>
                  </div>
                )}

                {/* Room Header with Edit & Delete */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800/80">
                  {editingRoomId === room.roomId ? (
                    <div className="flex items-center space-x-1.5" onClick={e => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editingName}
                        onChange={e => setEditingName(e.target.value)}
                        className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                      <button
                        onClick={() => handleSaveRoomName(room.roomId)}
                        className="p-1 rounded bg-emerald-600 text-white text-[10px]"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-white tracking-tight">
                        {room.roomName}
                      </span>
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          setEditingRoomId(room.roomId);
                          setEditingName(room.roomName);
                        }}
                        className="text-slate-400 hover:text-slate-200 transition"
                        title="Rename Room"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center space-x-1">
                    {/* Delete button (only if > 1 room) */}
                    {rooms.length > 1 && (
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          deleteRoom(room.roomId);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-500 transition"
                        title="Delete Room"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Metrics */}
                <div className="space-y-2 text-xs">
                  {/* Temperature */}
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                      <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                      <span>Temperature:</span>
                    </span>
                    <span className={`font-mono font-bold text-sm ${
                      room.temperature > 60 ? 'text-rose-500' : room.temperature >= 40 ? 'text-amber-500' : 'text-slate-900 dark:text-white'
                    }`}>
                      {room.temperature.toFixed(1)}°C
                    </span>
                  </div>

                  {/* Flame Detection */}
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                      <Flame className="w-3.5 h-3.5 text-rose-500" />
                      <span>Flame Sensor:</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isFlameDetected ? 'bg-rose-500/20 text-rose-500 animate-pulse' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                    }`}>
                      {room.flameDetectionStatus}
                    </span>
                  </div>

                  {/* Fire Status */}
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 dark:text-slate-400">Fire Status:</span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                      isFire 
                        ? 'bg-rose-600 text-white animate-pulse' 
                        : isHighTemp 
                          ? 'bg-amber-500 text-black' 
                          : 'bg-emerald-500/15 text-emerald-500'
                    }`}>
                      {room.fireStatus}
                    </span>
                  </div>

                  {/* Sprinkler Status */}
                  <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                      <Droplets className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Room Sprinkler:</span>
                    </span>
                    <span className={`font-mono font-bold text-xs ${
                      isSprinklerOn ? 'text-cyan-400 animate-pulse font-black' : 'text-slate-400'
                    }`}>
                      {room.sprinklerStatus}
                    </span>
                  </div>
                </div>

                {/* Quick Trigger Button inside card */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  {isFire ? (
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        resetRoom(room.roomId);
                      }}
                      className="w-full py-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center justify-center space-x-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset Room</span>
                    </button>
                  ) : (
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        triggerRoomFire(room.roomId);
                      }}
                      className="w-full py-1.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 text-[11px] font-bold flex items-center justify-center space-x-1"
                    >
                      <Flame className="w-3 h-3" />
                      <span>Trigger Fire</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Fire Simulation Control Panel (Section G) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Dynamic Control Panel */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center space-x-2">
                <Flame className="w-4 h-4 text-rose-500" />
                <span>Fire Simulation Control Panel (Section G)</span>
              </h3>
              <p className="text-xs text-slate-500">
                Selected Target: <b className="text-slate-800 dark:text-slate-200">{selectedRoom?.roomName || 'None'}</b>
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <label className="text-xs font-semibold text-slate-400">Select Room:</label>
              <select
                value={selectedRoomId}
                onChange={e => setSelectedRoomId(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white"
              >
                {rooms.map(r => (
                  <option key={r.roomId} value={r.roomId}>
                    {r.roomName} ({r.temperature.toFixed(0)}°C)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Temperature Slider & Quick Controls */}
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                <span>Simulated Temperature:</span>
                <span className="font-mono font-bold text-amber-500">{tempAdjustValue}°C</span>
              </div>
              <input
                type="range"
                min={20}
                max={120}
                value={tempAdjustValue}
                onChange={e => {
                  const val = Number(e.target.value);
                  setTempAdjustValue(val);
                  if (selectedRoom) setRoomTemp(selectedRoom.roomId, val);
                }}
                className="w-full accent-rose-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>20°C (Normal)</span>
                <span>40°C (High Warning)</span>
                <span>60°C (Fire Warning)</span>
                <span>120°C (Blaze)</span>
              </div>
            </div>

            {/* Quick Actions Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              <button
                onClick={() => {
                  if (selectedRoom) {
                    const nextStatus = selectedRoom.flameDetectionStatus === 'DETECTED' ? 'NOT DETECTED' : 'DETECTED';
                    setRoomFlame(selectedRoom.roomId, nextStatus);
                  }
                }}
                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-center space-x-1.5 transition"
              >
                <Flame className="w-3.5 h-3.5 text-rose-500" />
                <span>Toggle Flame</span>
              </button>

              <button
                onClick={() => {
                  if (selectedRoom) triggerRoomFire(selectedRoom.roomId);
                }}
                className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center justify-center space-x-1.5 shadow-md transition"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Trigger Fire</span>
              </button>

              <button
                onClick={() => {
                  if (selectedRoom) resetRoom(selectedRoom.roomId);
                }}
                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-center space-x-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Room</span>
              </button>

              <button
                onClick={() => resetAllRooms()}
                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-center space-x-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5 text-emerald-500" />
                <span>Reset All</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: 1-Click Verification Test Scenarios (Section J) */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Mandatory Test Scenarios (Section J)</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Instant verification of independent sprinkler logic
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <button
              onClick={() => runTestScenario(1)}
              className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-left transition"
            >
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>TEST 1: Kitchen Fire</span>
                <Play className="w-3 h-3 text-emerald-500" />
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Expected: <b>Only Kitchen sprinkler ON</b>
              </div>
            </button>

            <button
              onClick={() => runTestScenario(2)}
              className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-left transition"
            >
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>TEST 2: Bedroom 1 Fire</span>
                <Play className="w-3 h-3 text-emerald-500" />
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Expected: <b>Only Bedroom 1 sprinkler ON</b>
              </div>
            </button>

            <button
              onClick={() => runTestScenario(3)}
              className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-left transition"
            >
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>TEST 3: Kitchen + Living Room</span>
                <Play className="w-3 h-3 text-emerald-500" />
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Expected: <b>Both sprinklers ON; others OFF</b>
              </div>
            </button>

            <button
              onClick={() => runTestScenario(4)}
              className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-left transition"
            >
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>TEST 4: Reset Kitchen Fire</span>
                <Play className="w-3 h-3 text-emerald-500" />
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Expected: <b>Kitchen sprinkler OFF; others unchanged</b>
              </div>
            </button>

            <button
              onClick={() => runTestScenario(5)}
              className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-left transition"
            >
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>TEST 5: All Rooms Normal</span>
                <Play className="w-3 h-3 text-emerald-500" />
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Expected: <b>All sprinklers OFF</b>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Safety Disclaimer */}
      <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-slate-500 text-[11px] leading-relaxed">
        ⚠️ <b>Important Safety Disclaimer:</b> This is a software simulation only. Do not represent ordinary water sprinklers as suitable for extinguishing LPG or energized electrical fires. Simulated cylinder cooling must be distinguished from fire suppression. Real fire protection systems must be designed and installed by qualified professionals.
      </div>
    </div>
  );
};
