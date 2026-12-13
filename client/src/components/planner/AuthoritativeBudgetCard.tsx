import React from 'react';
import {
  Wallet,
  Home,
  Utensils,
  Footprints,
  Car,
  TreePine,
} from 'lucide-react';
import { AuthoritativeBudget } from '../../types';

interface AuthoritativeBudgetCardProps {
  budget: AuthoritativeBudget;
}

export const AuthoritativeBudgetCard: React.FC<AuthoritativeBudgetCardProps> = ({ budget }) => {
  const total = budget.grandTotal || 1;

  // Percentage shares for visual breakdown
  const stayPct = Math.round((budget.accommodation.totalStayCost / total) * 100);
  const actPct = Math.round((budget.activities.estimatedCost / total) * 100);
  const foodPct = Math.round((budget.food.totalFoodCost / total) * 100);
  const transportPct = Math.round((budget.transportation.estimatedCost / total) * 100);
  const miscPct = Math.max(0, 100 - (stayPct + actPct + foodPct + transportPct));

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-sand-200">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-sand-200">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-forest-700 bg-forest-50 px-2.5 py-1 rounded-md border border-forest-200">
            Authoritative Financial Engine
          </span>
          <h2 className="text-xl md:text-2xl font-serif font-bold text-charcoal-900 mt-2 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-forest-700" />
            Transparent Cost Breakdown
          </h2>
          <p className="text-xs md:text-sm text-charcoal-600 mt-0.5">
            Strict arithmetic calculations based on verified StayLocal tariffs & community fee rules
          </p>
        </div>

        <div className="text-right">
          <div className="text-xs text-charcoal-500">Calculated Trip Total</div>
          <div className="text-2xl md:text-3xl font-serif font-bold text-charcoal-900">
            ₹{budget.grandTotal.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-charcoal-500">
            Input Budget: ₹{budget.totalBudget.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Visual Multi-Segment Bar */}
      <div className="mt-6">
        <div className="w-full h-3 rounded-full overflow-hidden flex bg-sand-200">
          <div style={{ width: `${stayPct}%` }} className="bg-emerald-600" title={`Stay: ${stayPct}%`} />
          <div style={{ width: `${actPct}%` }} className="bg-amber-500" title={`Activities: ${actPct}%`} />
          <div style={{ width: `${foodPct}%` }} className="bg-orange-500" title={`Food: ${foodPct}%`} />
          <div style={{ width: `${transportPct}%` }} className="bg-sky-500" title={`Transport: ${transportPct}%`} />
          <div style={{ width: `${miscPct}%` }} className="bg-purple-500" title={`Reserve: ${miscPct}%`} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] text-charcoal-600 font-medium">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            Stay ({stayPct}%)
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
            Activities ({actPct}%)
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" />
            Food ({foodPct}%)
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" />
            Transit ({transportPct}%)
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block" />
            Reserve ({miscPct}%)
          </span>
        </div>
      </div>

      {/* Itemized Categories Grid */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Accommodation Item */}
        <div className="p-5 rounded-2xl border border-sand-200 bg-sand-50/40">
          <div className="flex items-center justify-between pb-3 border-b border-sand-200">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-800">
                <Home className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm text-charcoal-900">Homestay Lodging</span>
            </div>
            <span className="font-bold text-sm text-charcoal-900">
              ₹{budget.accommodation.totalStayCost.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="mt-3 space-y-1.5 text-xs text-charcoal-600">
            <div className="flex justify-between">
              <span>
                Base ({budget.accommodation.nights} nights × ₹
                {budget.accommodation.pricePerNight.toLocaleString('en-IN')})
              </span>
              <span className="font-medium text-charcoal-800">
                ₹{budget.accommodation.baseAmount.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-forest-700">
              <span className="flex items-center gap-1">
                <TreePine className="w-3.5 h-3.5" />
                Van Panchayat Forest Fund (5%)
              </span>
              <span className="font-medium">
                +₹{budget.accommodation.communityFee.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-charcoal-500">
              <span>Sustainable Tourism Tax (5%)</span>
              <span className="font-medium">
                +₹{budget.accommodation.taxAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Activities Item */}
        <div className="p-5 rounded-2xl border border-sand-200 bg-sand-50/40">
          <div className="flex items-center justify-between pb-3 border-b border-sand-200">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-800">
                <Footprints className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm text-charcoal-900">Activities & Guides</span>
            </div>
            <span className="font-bold text-sm text-charcoal-900">
              ₹{budget.activities.estimatedCost.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="mt-3 space-y-1.5 text-xs text-charcoal-600">
            {budget.activities.breakdown.length > 0 ? (
              budget.activities.breakdown.map((act, idx) => (
                <div key={idx} className="flex justify-between">
                  <span className="line-clamp-1">{act.name}</span>
                  <span className="font-medium text-charcoal-800 flex-shrink-0 ml-2">
                    {act.cost > 0 ? `₹${act.cost.toLocaleString('en-IN')}` : 'Included'}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-charcoal-500 italic">Self-guided village trails</div>
            )}
          </div>
        </div>

        {/* Food Item */}
        <div className="p-5 rounded-2xl border border-sand-200 bg-sand-50/40">
          <div className="flex items-center justify-between pb-3 border-b border-sand-200">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center text-orange-800">
                <Utensils className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm text-charcoal-900">Local Pahadi Dining</span>
            </div>
            <span className="font-bold text-sm text-charcoal-900">
              ₹{budget.food.totalFoodCost.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="mt-3 text-xs text-charcoal-600 space-y-1">
            <div className="flex justify-between">
              <span>Daily Rate per Person</span>
              <span className="font-medium text-charcoal-800">
                ₹{budget.food.dailyPerPersonRate.toLocaleString('en-IN')} / day
              </span>
            </div>
            <p className="text-[11px] text-charcoal-500 pt-1 leading-snug">
              {budget.food.notes}
            </p>
          </div>
        </div>

        {/* Transport & Reserve */}
        <div className="p-5 rounded-2xl border border-sand-200 bg-sand-50/40">
          <div className="flex items-center justify-between pb-3 border-b border-sand-200">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-100 flex items-center justify-center text-sky-800">
                <Car className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm text-charcoal-900">Transport & Reserve</span>
            </div>
            <span className="font-bold text-sm text-charcoal-900">
              ₹{(budget.transportation.estimatedCost + budget.miscellaneous.estimatedCost).toLocaleString('en-IN')}
            </span>
          </div>

          <div className="mt-3 text-xs text-charcoal-600 space-y-1.5">
            <div className="flex justify-between">
              <span>Local Transit / Shared Taxi</span>
              <span className="font-medium text-charcoal-800">
                ₹{budget.transportation.estimatedCost.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Emergency & Buffer Reserve</span>
              <span className="font-medium text-charcoal-800">
                ₹{budget.miscellaneous.estimatedCost.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-[11px] text-charcoal-500 pt-1 leading-snug">
              {budget.transportation.notes}
            </p>
          </div>
        </div>
      </div>

      {/* Community Impact Callout */}
      <div className="mt-6 p-4 rounded-2xl bg-forest-50/70 border border-forest-200/70 flex items-start gap-3 text-xs text-forest-900">
        <TreePine className="w-5 h-5 text-forest-700 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Community Economic Retention: </span>
          Over 90% of your total trip expenditure flows directly to your local village host, Van Panchayat forest conservation council, and licensed local mountain guides.
        </div>
      </div>
    </div>
  );
};
