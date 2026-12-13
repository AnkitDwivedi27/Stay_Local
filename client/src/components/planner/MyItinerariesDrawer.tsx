import React, { useEffect, useState } from 'react';
import {
  X,
  Compass,
  Calendar,
  Users,
  Wallet,
  Trash2,
  Loader2,
  Bookmark,
} from 'lucide-react';
import { AIItineraryRecord } from '../../types';
import { apiService } from '../../services/api';

interface MyItinerariesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectItinerary: (itinerary: AIItineraryRecord) => void;
}

export const MyItinerariesDrawer: React.FC<MyItinerariesDrawerProps> = ({
  isOpen,
  onClose,
  onSelectItinerary,
}) => {
  const [itineraries, setItineraries] = useState<AIItineraryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadItineraries();
    }
  }, [isOpen]);

  const loadItineraries = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiService.getMyItineraries();
      setItineraries(list);
    } catch (err: any) {
      setError(err.message || 'Failed to load itineraries');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this trip itinerary?')) return;
    setDeletingId(id);
    try {
      await apiService.deleteItinerary(id);
      setItineraries((prev) => prev.filter((item) => item.id !== id));
    } catch (err: any) {
      alert(err.message || 'Failed to delete itinerary');
    } finally {
      setDeletingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-left">
        {/* Drawer Header */}
        <div className="p-5 border-b border-sand-200 flex items-center justify-between bg-sand-50">
          <div className="flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-forest-700" />
            <h3 className="font-serif font-bold text-lg text-charcoal-900">
              My Saved Itineraries
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-sand-200 flex items-center justify-center text-charcoal-500 hover:text-charcoal-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-charcoal-500">
              <Loader2 className="w-8 h-8 animate-spin text-forest-700 mb-2" />
              <p className="text-sm">Fetching your travel plans...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              {error}
            </div>
          ) : itineraries.length === 0 ? (
            <div className="text-center py-16 text-charcoal-500">
              <Compass className="w-10 h-10 text-sand-400 mx-auto mb-2" />
              <p className="font-semibold text-charcoal-700 text-sm">No saved trips yet</p>
              <p className="text-xs text-charcoal-500 mt-1 max-w-xs mx-auto">
                Generate an itinerary using the AI planner to explore custom Himalayan routes.
              </p>
            </div>
          ) : (
            itineraries.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  onSelectItinerary(item);
                  onClose();
                }}
                className="p-4 rounded-2xl border border-sand-200 hover:border-forest-600 hover:bg-forest-50/30 transition-all cursor-pointer group bg-white shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-forest-700 px-2 py-0.5 bg-forest-50 rounded border border-forest-200">
                      {item.destinationName}
                    </span>
                    <h4 className="font-bold text-sm text-charcoal-900 mt-1.5 group-hover:text-forest-800 transition-colors">
                      {item.tripTitle}
                    </h4>
                  </div>

                  <button
                    onClick={(e) => handleDelete(item.id, e)}
                    disabled={deletingId === item.id}
                    className="text-charcoal-400 hover:text-red-600 p-1 rounded-lg transition-colors"
                    title="Delete itinerary"
                  >
                    {deletingId === item.id ? (
                      <Loader2 className="w-4 h-4 animate-spin text-red-600" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-charcoal-600">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-sand-500" />
                    <span>{item.durationDays} Days</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-sand-500" />
                    <span>{item.travellers.total} Travellers</span>
                  </div>
                  <div className="flex items-center gap-1.5 col-span-2 text-forest-800 font-semibold">
                    <Wallet className="w-3.5 h-3.5" />
                    <span>₹{item.budgetBreakdown?.grandTotal?.toLocaleString('en-IN') || item.budgetInput.toLocaleString('en-IN')}</span>
                    <span className="text-[10px] text-charcoal-400 font-normal ml-auto">
                      v{item.version}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
