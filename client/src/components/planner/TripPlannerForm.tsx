import React, { useState, useEffect } from 'react';
import {
  Compass,
  Calendar,
  Users,
  Wallet,
  Trees,
  Landmark,
  Flame,
  Utensils,
  Heart,
  Camera,
  Sparkles,
  Loader2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import {
  DestinationRecord,
  GenerateTripPayload,
  TripInterest,
  TravelStyle,
} from '../../types';
import { apiService } from '../../services/api';
import { Button } from '../ui/Button';

interface TripPlannerFormProps {
  onSubmit: (payload: GenerateTripPayload) => Promise<void>;
  isLoading: boolean;
  preselectedDestinationId?: string;
}

const INTEREST_OPTIONS: Array<{
  id: TripInterest;
  label: string;
  icon: React.ElementType;
  description: string;
}> = [
  { id: 'nature', label: 'Nature & Scenery', icon: Trees, description: 'Alpine meadows, deodar forests, waterfalls' },
  { id: 'culture', label: 'Heritage & Culture', icon: Landmark, description: 'Temples, Pahadi folklore, rural customs' },
  { id: 'adventure', label: 'Trekking & Trails', icon: Flame, description: 'Ridge walks, day hikes, camping' },
  { id: 'local_food', label: 'Pahadi Cuisine', icon: Utensils, description: 'Bhaang ki chutney, Mandua roti, local cafes' },
  { id: 'sightseeing', label: 'Scenic Viewpoints', icon: Camera, description: 'Snow peaks, starry night skies, rustic hamlets' },
  { id: 'relaxation', label: 'Slow & Relaxation', icon: Heart, description: 'Porch chai, bird sounds, peaceful solitude' },
];

const STYLE_OPTIONS: Array<{
  id: TravelStyle;
  label: string;
  sub: string;
  badge: string;
}> = [
  { id: 'relaxed', label: 'Slow & Gentle', sub: '1-2 scenic activities a day with ample porch tea & reading time', badge: 'Zen' },
  { id: 'balanced', label: 'Balanced Pace', sub: '2-3 activities per day blending easy trails, meals & local immersion', badge: 'Popular' },
  { id: 'adventurous', label: 'Active Explorer', sub: 'Full day of ridge walks, village hikes & artisan workshops', badge: 'High Energy' },
];

const BUDGET_PRESETS = [
  { label: '₹12,000 (Solo / Eco)', value: 12000 },
  { label: '₹25,000 (Couple / Balanced)', value: 25000 },
  { label: '₹45,000 (Family / Immersive)', value: 45000 },
  { label: '₹80,000 (Premium Pahadi)', value: 80000 },
];

export const TripPlannerForm: React.FC<TripPlannerFormProps> = ({
  onSubmit,
  isLoading,
  preselectedDestinationId,
}) => {
  const [destinations, setDestinations] = useState<DestinationRecord[]>([]);
  const [destinationLoading, setDestinationLoading] = useState(true);
  const [selectedDestination, setSelectedDestination] = useState<string>(preselectedDestinationId || '');

  // Tomorrow as default start
  const getDefaultStartDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  };

  // 4 days later as default end
  const getDefaultEndDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 6);
    return d.toISOString().split('T')[0];
  };

  const [startDate, setStartDate] = useState<string>(getDefaultStartDate());
  const [endDate, setEndDate] = useState<string>(getDefaultEndDate());
  const [adults, setAdults] = useState<number>(2);
  const [children, setChildren] = useState<number>(0);
  const [budget, setBudget] = useState<number>(25000);
  const [selectedInterests, setSelectedInterests] = useState<TripInterest[]>(['nature', 'local_food', 'culture']);
  const [travelStyle, setTravelStyle] = useState<TravelStyle>('balanced');
  const [preferences, setPreferences] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadDestinations() {
      try {
        const list = await apiService.getDestinations();
        if (mounted) {
          setDestinations(list);
          if (!selectedDestination && list.length > 0) {
            // Default to first destination (or preselected)
            setSelectedDestination(preselectedDestinationId || list[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load destinations:', err);
      } finally {
        if (mounted) setDestinationLoading(false);
      }
    }
    loadDestinations();
    return () => {
      mounted = false;
    };
  }, [preselectedDestinationId]);

  const toggleInterest = (interest: TripInterest) => {
    if (selectedInterests.includes(interest)) {
      if (selectedInterests.length === 1) return; // Keep at least one
      setSelectedInterests(selectedInterests.filter((i) => i !== interest));
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  // Duration in days
  const durationDays = (() => {
    if (!startDate || !endDate) return 0;
    const s = new Date(startDate);
    const e = new Date(endDate);
    const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!selectedDestination) {
      setValidationError('Please select a Himalayan destination.');
      return;
    }

    if (durationDays < 1) {
      setValidationError('Departure date must be at least 1 day after arrival.');
      return;
    }

    if (durationDays > 14) {
      setValidationError('Trip duration cannot exceed 14 days.');
      return;
    }

    if (budget < 3000) {
      setValidationError('Please set a minimum budget of ₹3,000 for realistic planning.');
      return;
    }

    if (selectedInterests.length === 0) {
      setValidationError('Select at least one travel interest.');
      return;
    }

    const payload: GenerateTripPayload = {
      destinationId: selectedDestination,
      startDate,
      endDate,
      travellers: {
        adults,
        children,
      },
      budget,
      interests: selectedInterests,
      travelStyle,
      preferences: preferences.trim() || undefined,
    };

    try {
      await onSubmit(payload);
    } catch (err: any) {
      setValidationError(err.message || 'Failed to generate itinerary. Please try again.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-sand-200">
      {/* Header Banner */}
      <div className="flex items-center gap-3 pb-6 border-b border-sand-200">
        <div className="w-12 h-12 rounded-2xl bg-forest-100 flex items-center justify-center text-forest-800 shadow-inner">
          <Sparkles className="w-6 h-6 text-forest-700 animate-pulse" />
        </div>
        <div>
          <h2 className="text-xl md:text-2xl font-serif font-bold text-charcoal-900">
            Craft Your Himalayan Journey
          </h2>
          <p className="text-xs md:text-sm text-charcoal-600">
            Grounded in real Uttarakhand homestays, verified guides, artisan crafts & live bed availability
          </p>
        </div>
      </div>

      {validationError && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      <div className="mt-6 space-y-6">
        {/* Destination Selection */}
        <div>
          <label className="block text-sm font-semibold text-charcoal-900 mb-2 flex items-center gap-2">
            <Compass className="w-4 h-4 text-forest-700" />
            Where in the Himalayas do you want to explore?
          </label>
          {destinationLoading ? (
            <div className="h-12 bg-sand-100 rounded-xl animate-pulse" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {destinations.map((dest) => {
                const isSelected = selectedDestination === dest.id;
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => setSelectedDestination(dest.id)}
                    className={`text-left p-3.5 rounded-2xl border-2 transition-all duration-200 ${
                      isSelected
                        ? 'border-forest-700 bg-forest-50/70 shadow-sm'
                        : 'border-sand-200 hover:border-sand-400 bg-white'
                    }`}
                  >
                    <div className="font-semibold text-charcoal-900 text-sm">{dest.name}</div>
                    <div className="text-xs text-charcoal-500">{dest.district}, Uttarakhand</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Dates & Duration */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-charcoal-900 mb-2 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-forest-700" />
              Arrival Date
            </label>
            <input
              type="date"
              value={startDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-sand-300 focus:border-forest-600 focus:ring-2 focus:ring-forest-100 text-sm font-medium text-charcoal-800"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-charcoal-900 mb-2 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-forest-700" />
              Departure Date ({durationDays} {durationDays === 1 ? 'day' : 'days'})
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-sand-300 focus:border-forest-600 focus:ring-2 focus:ring-forest-100 text-sm font-medium text-charcoal-800"
              required
            />
          </div>
        </div>

        {/* Travellers & Bed Requirements */}
        <div>
          <label className="block text-sm font-semibold text-charcoal-900 mb-2 flex items-center gap-2">
            <Users className="w-4 h-4 text-forest-700" />
            Travellers
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-sand-50 rounded-2xl border border-sand-200">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-charcoal-800 text-sm">Adults</div>
                <div className="text-xs text-charcoal-500">Age 13+ (1 bed each)</div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={adults <= 1}
                  onClick={() => setAdults(adults - 1)}
                  className="w-8 h-8 rounded-lg bg-white border border-sand-300 text-charcoal-700 font-bold disabled:opacity-40"
                >
                  -
                </button>
                <span className="font-semibold text-sm w-4 text-center">{adults}</span>
                <button
                  type="button"
                  disabled={adults >= 10}
                  onClick={() => setAdults(adults + 1)}
                  className="w-8 h-8 rounded-lg bg-white border border-sand-300 text-charcoal-700 font-bold disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-charcoal-800 text-sm">Children</div>
                <div className="text-xs text-charcoal-500">Age 0-12</div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={children <= 0}
                  onClick={() => setChildren(children - 1)}
                  className="w-8 h-8 rounded-lg bg-white border border-sand-300 text-charcoal-700 font-bold disabled:opacity-40"
                >
                  -
                </button>
                <span className="font-semibold text-sm w-4 text-center">{children}</span>
                <button
                  type="button"
                  disabled={children >= 6}
                  onClick={() => setChildren(children + 1)}
                  className="w-8 h-8 rounded-lg bg-white border border-sand-300 text-charcoal-700 font-bold disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Budget in INR */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-semibold text-charcoal-900 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-forest-700" />
              Total Trip Budget (₹ INR)
            </label>
            <span className="text-base font-bold text-forest-800">
              ₹{budget.toLocaleString('en-IN')}
            </span>
          </div>

          <input
            type="range"
            min={5000}
            max={150000}
            step={1000}
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
            className="w-full accent-forest-700 h-2 bg-sand-200 rounded-lg cursor-pointer"
          />

          {/* Quick presets */}
          <div className="flex flex-wrap gap-2 mt-3">
            {BUDGET_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setBudget(preset.value)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                  budget === preset.value
                    ? 'bg-forest-700 text-white border-forest-700 font-semibold'
                    : 'bg-sand-50 hover:bg-sand-100 text-charcoal-700 border-sand-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interests */}
        <div>
          <label className="block text-sm font-semibold text-charcoal-900 mb-2">
            What experiences excite you most? (Select multiple)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {INTEREST_OPTIONS.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedInterests.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleInterest(item.id)}
                  className={`p-3 rounded-2xl border-2 text-left flex flex-col gap-1.5 transition-all ${
                    isSelected
                      ? 'border-forest-700 bg-forest-50/80 shadow-xs'
                      : 'border-sand-200 hover:border-sand-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-forest-700' : 'text-charcoal-600'}`} />
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-forest-700" />
                    )}
                  </div>
                  <div className="font-semibold text-xs text-charcoal-900">{item.label}</div>
                  <div className="text-[11px] text-charcoal-500 line-clamp-1">{item.description}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Travel Style */}
        <div>
          <label className="block text-sm font-semibold text-charcoal-900 mb-2">
            Pace & Travel Style
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {STYLE_OPTIONS.map((style) => {
              const isSelected = travelStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setTravelStyle(style.id)}
                  className={`p-3 rounded-2xl border-2 text-left transition-all ${
                    isSelected
                      ? 'border-forest-700 bg-forest-50 shadow-xs'
                      : 'border-sand-200 hover:border-sand-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-xs text-charcoal-900">{style.label}</span>
                    <span className="text-[10px] uppercase font-bold text-forest-700 px-1.5 py-0.5 bg-forest-100 rounded-md">
                      {style.badge}
                    </span>
                  </div>
                  <div className="text-[11px] text-charcoal-500 leading-snug">{style.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Preferences / Accessibility */}
        <div>
          <label className="block text-sm font-semibold text-charcoal-900 mb-1 flex items-center justify-between">
            <span>Special Requests & Preferences (Optional)</span>
            <span className="text-xs text-charcoal-400 font-normal">Dietary, mobility, offbeat vibes</span>
          </label>
          <textarea
            value={preferences}
            onChange={(e) => setPreferences(e.target.value)}
            placeholder="e.g. Vegetarian Pahadi food only; prefer quiet village over crowded town; traveling with senior citizen so avoid steep rock climbing..."
            rows={2}
            className="w-full px-4 py-3 rounded-xl border border-sand-300 focus:border-forest-600 focus:ring-2 focus:ring-forest-100 text-sm text-charcoal-800 placeholder-charcoal-400"
          />
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <Button
            type="submit"
            disabled={isLoading || destinationLoading || durationDays < 1}
            variant="primary"
            size="lg"
            className="w-full py-4 text-base rounded-2xl shadow-md hover:shadow-lg transition-all"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                Analyzing Homestays, Trails & Van Panchayat Guidelines...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                Generate Grounded Himalayan Itinerary ({durationDays} Days)
              </span>
            )}
          </Button>
          <p className="text-center text-xs text-charcoal-500 mt-2.5 flex items-center justify-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-forest-600" />
            Zero fake listings. All homestays, rates, guides and taxes are calculated from live database records.
          </p>
        </div>
      </div>
    </form>
  );
};
