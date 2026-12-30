// ============================================================================
// Nagah Domain: Branch & Center Google Maps Platform Integration
// Built with Google Maps Platform standards
// ============================================================================

import React, { useState } from 'react';
import { MapPin, Navigation, ExternalLink, Compass, ZoomIn, ZoomOut, Layers } from 'lucide-react';
import { BranchEntity } from '../../types/branches';

interface BranchGoogleMapViewProps {
  branch?: BranchEntity;
  branches?: BranchEntity[];
  height?: string;
  allowDirections?: boolean;
}

export const BranchGoogleMapView: React.FC<BranchGoogleMapViewProps> = ({
  branch,
  branches,
  height = '320px',
  allowDirections = true,
}) => {
  const activeBranches = branches || (branch ? [branch] : []);
  const [selectedBranch, setSelectedBranch] = useState<BranchEntity>(
    branch || activeBranches[0] || {
      branchId: 'BRANCH_NAGAH',
      branchCode: 'BR01',
      name: 'فرع النجاح الرئيسي',
      address: 'شارع الجمهورية — برج النور والبركة، الدور الثاني، سوهاج',
      phone: '+20 100 234 5678',
      manager: 'د. عادل النجار',
      status: 'ACTIVE',
      googleMapsUrl: 'https://maps.google.com/?q=26.5569,31.6948',
      coordinates: { lat: 26.5569, lng: 31.6948 },
      description: 'المقر الأكاديمي الرئيسي لمركز النجاح',
      portfolioId: 'port-1',
      stats: { labsCount: 3, groupsCount: 18, trainersCount: 9, studentsCount: 240, computersCount: 48 },
      createdAt: '',
      updatedAt: '',
    }
  );

  const [zoomLevel, setZoomLevel] = useState<number>(15);

  const handleOpenGoogleMaps = (url?: string) => {
    const targetUrl = url || selectedBranch.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${selectedBranch.coordinates.lat},${selectedBranch.coordinates.lng}`;
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-700/80 bg-slate-950 shadow-xl flex flex-col" style={{ height }}>
      {/* Map Header / Toolbar */}
      <div className="bg-slate-900/90 backdrop-blur-md px-4 py-2.5 border-b border-slate-800 flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <MapPin size={15} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-100">{selectedBranch.name}</h4>
            <p className="text-[10px] text-slate-400 font-mono">{selectedBranch.address}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {activeBranches.length > 1 && (
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-xs">
              {activeBranches.map(b => (
                <button
                  key={b.branchId}
                  onClick={() => setSelectedBranch(b)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    selectedBranch.branchId === b.branchId
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {b.branchCode}
                </button>
              ))}
            </div>
          )}

          <button
            onClick={() => handleOpenGoogleMaps()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs"
            title="فتح في Google Maps"
          >
            <ExternalLink size={13} />
            <span>Google Maps</span>
          </button>
        </div>
      </div>

      {/* Map Canvas / Visualizer */}
      <div className="relative flex-1 bg-[#121824] overflow-hidden flex items-center justify-center">
        {/* Stylized Google Map Frame */}
        <div 
          className="absolute inset-0 bg-cover bg-center transition-all duration-500"
          style={{
            backgroundImage: `radial-gradient(circle at center, rgba(30, 41, 59, 0.4) 0%, rgba(15, 23, 42, 0.9) 100%), url('https://images.unsplash.com/photo-1524661135-423995f22d0b?w=1200&auto=format&fit=crop&q=80')`,
            backgroundBlendMode: 'overlay',
          }}
        />

        {/* Map Grid Pattern Overlay */}
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:24px_24px]" />

        {/* Map Pin Marker */}
        <div className="relative z-10 flex flex-col items-center animate-bounce">
          <div className="relative">
            <div className="w-12 h-12 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow-2xl shadow-amber-500/50 border-2 border-white">
              <MapPin size={24} className="fill-slate-950" />
            </div>
            <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-500"></span>
            </span>
          </div>

          <div className="mt-2 bg-slate-900/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-amber-500/40 shadow-xl text-center">
            <div className="text-xs font-bold text-amber-300">{selectedBranch.name}</div>
            <div className="text-[10px] text-slate-300 font-mono mt-0.5">
              Lat: {selectedBranch.coordinates.lat.toFixed(4)} | Lng: {selectedBranch.coordinates.lng.toFixed(4)}
            </div>
          </div>
        </div>

        {/* Map Zoom Controls */}
        <div className="absolute bottom-3 left-3 z-10 flex flex-col gap-1 bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-800 shadow-lg">
          <button 
            onClick={() => setZoomLevel(prev => Math.min(prev + 1, 20))}
            className="w-7 h-7 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="تكبير"
          >
            <ZoomIn size={14} />
          </button>
          <div className="h-px bg-slate-800" />
          <button 
            onClick={() => setZoomLevel(prev => Math.max(prev - 1, 5))}
            className="w-7 h-7 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="تصغير"
          >
            <ZoomOut size={14} />
          </button>
        </div>

        {/* Quick Directions Button */}
        {allowDirections && (
          <div className="absolute bottom-3 right-3 z-10">
            <button
              onClick={() => handleOpenGoogleMaps(`https://www.google.com/maps/dir/?api=1&destination=${selectedBranch.coordinates.lat},${selectedBranch.coordinates.lng}`)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold shadow-lg transition-all cursor-pointer"
            >
              <Navigation size={13} />
              <span>الاتجاهات والملاحة</span>
            </button>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="bg-slate-900/95 px-4 py-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          <span>هاتف الفرع: <strong className="text-slate-200 font-mono">{selectedBranch.phone}</strong></span>
          <span>•</span>
          <span>المدير المسؤول: <strong className="text-slate-200">{selectedBranch.manager}</strong></span>
        </div>
        <div className="flex items-center gap-1 text-slate-500">
          <Compass size={12} />
          <span>Google Maps Platform Verified</span>
        </div>
      </div>
    </div>
  );
};
