import React, { useState } from 'react';
import {
  Sunrise,
  Sun,
  Sunset,
  Clock,
  MapPin,
  ChevronDown,
  ChevronUp,
  Footprints,
  Sparkles,
} from 'lucide-react';
import { ItineraryDay, ActivityType } from '../../types';

interface DayWiseScheduleCardProps {
  days: ItineraryDay[];
}

const ACTIVITY_TYPE_LABELS: Record<ActivityType, { label: string; color: string }> = {
  stay_checkin: { label: 'Check-in & Welcome', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  stay_checkout: { label: 'Check-out & Farewell', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  homestay_relaxation: { label: 'Porch Chai & Solitude', color: 'bg-sky-50 text-sky-800 border-sky-200' },
  experience: { label: 'Curated Experience', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  trek: { label: 'Himalayan Trek', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  culture: { label: 'Heritage & Temple', color: 'bg-purple-50 text-purple-800 border-purple-200' },
  food: { label: 'Pahadi Dining', color: 'bg-orange-50 text-orange-800 border-orange-200' },
  craft_visit: { label: 'Artisan Workshop', color: 'bg-rose-50 text-rose-800 border-rose-200' },
  sightseeing: { label: 'Scenic Viewpoint', color: 'bg-teal-50 text-teal-800 border-teal-200' },
  transit: { label: 'Scenic Transit', color: 'bg-sand-100 text-charcoal-700 border-sand-300' },
};

const TIME_SLOT_CONFIG = {
  morning: {
    label: 'Morning',
    icon: Sunrise,
    gradient: 'from-amber-500/10 to-orange-500/10 text-amber-700',
  },
  afternoon: {
    label: 'Afternoon',
    icon: Sun,
    gradient: 'from-sky-500/10 to-blue-500/10 text-sky-700',
  },
  evening: {
    label: 'Evening',
    icon: Sunset,
    gradient: 'from-purple-500/10 to-indigo-500/10 text-purple-700',
  },
};

export const DayWiseScheduleCard: React.FC<DayWiseScheduleCardProps> = ({ days }) => {
  // Track open day tabs; default all open for effortless viewing
  const [openDays, setOpenDays] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {};
    days.forEach((d) => {
      initial[d.dayNumber] = true;
    });
    return initial;
  });

  const toggleDay = (dayNum: number) => {
    setOpenDays((prev) => ({ ...prev, [dayNum]: !prev[dayNum] }));
  };

  const expandAll = () => {
    const all: Record<number, boolean> = {};
    days.forEach((d) => (all[d.dayNumber] = true));
    setOpenDays(all);
  };

  const collapseAll = () => {
    setOpenDays({});
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-sand-200">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-sand-200">
        <div>
          <h2 className="text-xl md:text-2xl font-serif font-bold text-charcoal-900 flex items-center gap-2">
            <Footprints className="w-5 h-5 text-forest-700" />
            Day-by-Day Himalayan Schedule
          </h2>
          <p className="text-xs md:text-sm text-charcoal-600 mt-0.5">
            Balanced daily rhythm with natural acclimatization, scenic trails and verified community hosts
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={expandAll}
            className="text-forest-700 hover:text-forest-800 font-semibold underline px-2 py-1"
          >
            Expand All
          </button>
          <span className="text-sand-400">•</span>
          <button
            onClick={collapseAll}
            className="text-charcoal-600 hover:text-charcoal-800 font-medium px-2 py-1"
          >
            Collapse All
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {days.map((day) => {
          const isOpen = !!openDays[day.dayNumber];
          return (
            <div
              key={day.dayNumber}
              className="border border-sand-200 rounded-2xl overflow-hidden transition-all duration-200 bg-sand-50/40"
            >
              {/* Day Header Accordion */}
              <button
                type="button"
                onClick={() => toggleDay(day.dayNumber)}
                className="w-full p-4 md:p-5 flex items-center justify-between text-left hover:bg-sand-100/60 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-forest-700 text-white flex flex-col items-center justify-center font-serif shadow-sm">
                    <span className="text-[10px] uppercase tracking-wider text-forest-200">Day</span>
                    <span className="text-base font-bold leading-tight">{day.dayNumber}</span>
                  </div>
                  <div>
                    <div className="text-base font-bold text-charcoal-900">{day.title}</div>
                    <div className="text-xs text-charcoal-500 flex items-center gap-2 mt-0.5">
                      <span>{day.date}</span>
                      <span>•</span>
                      <span className="text-forest-700 font-medium italic">{day.theme}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-charcoal-400">
                  <span className="text-xs text-charcoal-500 font-medium hidden sm:inline">
                    {day.activities.length} {day.activities.length === 1 ? 'activity' : 'activities'}
                  </span>
                  {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </button>

              {/* Day Content */}
              {isOpen && (
                <div className="p-4 md:p-6 bg-white border-t border-sand-200 space-y-4">
                  {day.dayNotes && (
                    <div className="p-3 bg-forest-50/70 border border-forest-200/60 rounded-xl text-xs text-forest-800 flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-forest-700 flex-shrink-0 mt-0.5" />
                      <span>{day.dayNotes}</span>
                    </div>
                  )}

                  <div className="space-y-3">
                    {day.activities.map((act, idx) => {
                      const timeCfg = TIME_SLOT_CONFIG[act.timeSlot] || TIME_SLOT_CONFIG.morning;
                      const SlotIcon = timeCfg.icon;
                      const typeBadge = ACTIVITY_TYPE_LABELS[act.activityType] || {
                        label: act.activityType,
                        color: 'bg-sand-100 text-charcoal-700 border-sand-300',
                      };

                      return (
                        <div
                          key={idx}
                          className="p-4 rounded-2xl border border-sand-200 hover:border-sand-300 transition-all bg-white shadow-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-sand-100">
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${timeCfg.gradient}`}
                              >
                                <SlotIcon className="w-3.5 h-3.5" />
                                {timeCfg.label}
                              </span>
                              <span
                                className={`text-[11px] px-2 py-0.5 rounded-md font-medium border ${typeBadge.color}`}
                              >
                                {typeBadge.label}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-xs font-medium text-charcoal-600">
                              <span className="flex items-center gap-1 text-charcoal-500">
                                <Clock className="w-3.5 h-3.5" />
                                {act.estimatedDuration}
                              </span>
                              {act.estimatedCost > 0 ? (
                                <span className="font-semibold text-charcoal-800">
                                  ₹{act.estimatedCost.toLocaleString('en-IN')}
                                </span>
                              ) : (
                                <span className="text-emerald-700 font-semibold">Included</span>
                              )}
                            </div>
                          </div>

                          <div className="mt-2.5">
                            <h4 className="font-bold text-charcoal-900 text-sm md:text-base">
                              {act.title}
                            </h4>
                            <p className="text-xs md:text-sm text-charcoal-600 mt-1 leading-relaxed">
                              {act.description}
                            </p>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-500 pt-2 border-t border-sand-100">
                            <span className="flex items-center gap-1 text-charcoal-600">
                              <MapPin className="w-3.5 h-3.5 text-forest-600" />
                              {act.location}
                            </span>
                            {act.notes && (
                              <span className="text-[11px] italic text-charcoal-500">
                                Note: {act.notes}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
