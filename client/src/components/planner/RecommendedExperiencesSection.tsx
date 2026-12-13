import React from 'react';
import {
  Compass,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { ExperienceRecord, AuthoritativeBudget } from '../../types';

interface RecommendedExperiencesSectionProps {
  experiences?: ExperienceRecord[];
  activityBreakdown?: AuthoritativeBudget['activities']['breakdown'];
}

export const RecommendedExperiencesSection: React.FC<RecommendedExperiencesSectionProps> = ({
  experiences = [],
  activityBreakdown = [],
}) => {
  if (experiences.length === 0 && activityBreakdown.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-sand-200">
      <div className="pb-6 border-b border-sand-200">
        <span className="text-xs uppercase font-bold tracking-wider text-clay-700 bg-clay-50 px-2.5 py-1 rounded-md border border-clay-200">
          Cultural Immersion & Trails
        </span>
        <h2 className="text-xl md:text-2xl font-serif font-bold text-charcoal-900 mt-2 flex items-center gap-2">
          <Compass className="w-5 h-5 text-clay-600" />
          Recommended Regional Experiences
        </h2>
        <p className="text-xs md:text-sm text-charcoal-600 mt-0.5">
          Curated heritage walks, traditional artisan ateliers and scenic Himalayan trails
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {experiences.map((exp) => (
          <div
            key={exp.id}
            className="p-5 rounded-2xl border border-sand-200 hover:border-sand-300 transition-all bg-sand-50/30 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-clay-100 text-clay-800 capitalize">
                  {exp.category.replace(/_/g, ' ')}
                </span>
                <span className="text-xs text-charcoal-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-forest-600" />
                  {exp.locality}, {exp.district}
                </span>
              </div>

              <h4 className="font-bold text-base text-charcoal-900">{exp.title}</h4>
              <p className="mt-1.5 text-xs text-charcoal-600 line-clamp-2 leading-relaxed">
                {exp.description}
              </p>

              {exp.highlights && exp.highlights.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {exp.highlights.slice(0, 3).map((h, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-sand-200 text-charcoal-700 font-medium"
                    >
                      • {h}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {exp.responsibleTravelGuideline && (
              <div className="mt-4 pt-3 border-t border-sand-200/80 text-[11px] text-forest-800 flex items-start gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-forest-700 flex-shrink-0 mt-0.5" />
                <span className="line-clamp-2">Guideline: {exp.responsibleTravelGuideline}</span>
              </div>
            )}
          </div>
        ))}

        {/* Fallback to activity breakdown items if full experience objects are not loaded */}
        {experiences.length === 0 &&
          activityBreakdown.map((act, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl border border-sand-200 bg-sand-50/40 flex items-center justify-between"
            >
              <div>
                <div className="font-semibold text-sm text-charcoal-900">{act.name}</div>
                <div className="text-xs text-charcoal-500 mt-0.5">
                  {act.isKnownPrice ? 'Verified Regional Rate' : 'Estimated Local Cost'}
                </div>
              </div>
              <div className="font-bold text-sm text-forest-800">
                {act.cost > 0 ? `₹${act.cost.toLocaleString('en-IN')}` : 'Included'}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};
