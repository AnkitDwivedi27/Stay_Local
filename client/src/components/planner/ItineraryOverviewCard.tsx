import React from 'react';
import {
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Bookmark,
  Sparkles,
  TrendingDown,
  Info,
} from 'lucide-react';
import { AIItineraryRecord } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface ItineraryOverviewCardProps {
  itinerary: AIItineraryRecord;
  onReset: () => void;
  onSave?: () => Promise<void>;
  isSaving?: boolean;
}

export const ItineraryOverviewCard: React.FC<ItineraryOverviewCardProps> = ({
  itinerary,
  onReset,
  onSave,
  isSaving,
}) => {
  const budget = itinerary.budgetBreakdown;
  const isWithinBudget = budget.status === 'within_budget';
  const utilization = Math.min(100, Math.round(budget.budgetUtilizationPercent || 0));

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-sand-200">
      {/* Top bar: destination + actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-sand-200">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="forest" className="px-3 py-1 text-xs font-semibold">
            <MapPin className="w-3.5 h-3.5" />
            {itinerary.destinationName}, {itinerary.district}
          </Badge>
          <Badge variant="clay" className="px-3 py-1 text-xs">
            {itinerary.durationDays} Days / {Math.max(1, itinerary.durationDays - 1)} Nights
          </Badge>
          <span className="text-xs font-mono px-2 py-0.5 bg-sand-100 rounded text-charcoal-600 border border-sand-300">
            Version {itinerary.version}
          </span>
          <span className="text-xs capitalize px-2.5 py-0.5 rounded-full bg-mountain-50 text-mountain-800 font-medium">
            {itinerary.travelStyle.replace('_', ' ')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onSave && itinerary.status === 'draft' && (
            <Button
              variant="outline"
              size="sm"
              onClick={onSave}
              disabled={isSaving}
              className="text-xs"
            >
              <Bookmark className="w-3.5 h-3.5 mr-1" />
              {isSaving ? 'Saving...' : 'Save Trip'}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-xs text-charcoal-600 hover:text-charcoal-900"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Plan Another
          </Button>
        </div>
      </div>

      {/* Main Title & Summary */}
      <div className="mt-6">
        <h1 className="text-2xl md:text-3xl font-serif font-bold text-charcoal-900 tracking-tight">
          {itinerary.tripTitle}
        </h1>
        <p className="mt-2 text-charcoal-700 leading-relaxed text-sm md:text-base">
          {itinerary.tripSummary}
        </p>
      </div>

      {/* Metadata strip: dates, travellers, budget */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-sand-50 rounded-2xl border border-sand-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-forest-100 flex items-center justify-center text-forest-700">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-charcoal-500 font-medium">Dates</div>
            <div className="text-sm font-semibold text-charcoal-900">
              {formatDate(itinerary.startDate)} – {formatDate(itinerary.endDate)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-clay-100 flex items-center justify-center text-clay-700">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-charcoal-500 font-medium">Group Size</div>
            <div className="text-sm font-semibold text-charcoal-900">
              {itinerary.travellers.adults} Adults
              {itinerary.travellers.children > 0 && `, ${itinerary.travellers.children} Children`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              isWithinBudget ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}
          >
            {isWithinBudget ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
          </div>
          <div>
            <div className="text-xs text-charcoal-500 font-medium">Authoritative Budget</div>
            <div className="text-sm font-bold text-charcoal-900">
              ₹{budget.grandTotal.toLocaleString('en-IN')}{' '}
              <span className="text-xs font-normal text-charcoal-500">
                / ₹{budget.totalBudget.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Budget Health Bar */}
      <div className="mt-4 p-4 rounded-2xl border bg-white">
        <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
          <span className="text-charcoal-700 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-forest-600" />
            Budget Utilization: {utilization}%
          </span>
          {isWithinBudget ? (
            <span className="text-emerald-700 flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" />
              ₹{Math.abs(budget.difference).toLocaleString('en-IN')} under budget
            </span>
          ) : (
            <span className="text-amber-700 flex items-center gap-1 font-bold">
              <AlertTriangle className="w-3.5 h-3.5" />
              Exceeds budget by ₹{budget.difference.toLocaleString('en-IN')}
            </span>
          )}
        </div>

        {/* Progress bar */}
        <div className="w-full h-2.5 bg-sand-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              isWithinBudget ? 'bg-forest-600' : 'bg-amber-500'
            }`}
            style={{ width: `${Math.min(100, utilization)}%` }}
          />
        </div>

        {budget.advice && (
          <p className="mt-2 text-xs text-charcoal-600 flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-forest-600 flex-shrink-0 mt-0.5" />
            <span>{budget.advice}</span>
          </p>
        )}
      </div>

      {/* Interests pill list */}
      {itinerary.interests && itinerary.interests.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-charcoal-500 mr-1 font-medium">Interests:</span>
          {itinerary.interests.map((i) => (
            <span
              key={i}
              className="text-[11px] px-2.5 py-1 rounded-full bg-sand-100 text-charcoal-700 border border-sand-300 font-medium capitalize"
            >
              #{i}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
