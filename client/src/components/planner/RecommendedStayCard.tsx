import React from 'react';
import {
  Home,
  MapPin,
  Bed,
  ArrowRight,
} from 'lucide-react';
import { AccommodationRecord } from '../../types';
import { VerificationBadge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface RecommendedStayCardProps {
  stay: AccommodationRecord;
  checkIn: string;
  checkOut: string;
  nights: number;
  travellersCount: number;
  onBook: (stay: AccommodationRecord) => void;
}

export const RecommendedStayCard: React.FC<RecommendedStayCardProps> = ({
  stay,
  checkIn,
  checkOut,
  nights,
  travellersCount,
  onBook,
}) => {
  const pricePerNight = stay.pricePerNight ?? 1800;
  const baseCost = pricePerNight * Math.max(1, nights);
  const panchayatFee = Math.round(baseCost * 0.05);
  const tourismTax = Math.round(baseCost * 0.05);
  const totalCost = baseCost + panchayatFee + tourismTax;

  const imageUrl =
    (stay.images && stay.images.length > 0 && stay.images[0]) ||
    stay.imagePlaceholder ||
    'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80';

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-sand-200">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-sand-200">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-forest-700 bg-forest-50 px-2.5 py-1 rounded-md border border-forest-200">
            Recommended Verified Homestay
          </span>
          <h2 className="text-xl md:text-2xl font-serif font-bold text-charcoal-900 mt-2 flex items-center gap-2">
            <Home className="w-5 h-5 text-forest-700" />
            Your Himalayan Basecamp
          </h2>
          <p className="text-xs md:text-sm text-charcoal-600 mt-0.5">
            Independently verified with live bed availability and direct local host benefits
          </p>
        </div>

        <VerificationBadge status={stay.verificationStatus} />
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Stay Image */}
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden aspect-[4/3] bg-sand-200 shadow-inner group">
          <img
            src={imageUrl}
            alt={stay.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80';
            }}
          />
          <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-lg text-xs font-semibold text-charcoal-800 shadow-sm">
            {stay.category.replace('_', ' ').toUpperCase()}
          </div>
          <div className="absolute bottom-3 left-3 right-3 bg-black/60 backdrop-blur-xs text-white p-2.5 rounded-xl text-xs flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium">
              <Bed className="w-3.5 h-3.5 text-forest-300" />
              {stay.totalBeds ?? 4} Total Beds Inventory
            </span>
            <span className="text-[11px] text-sand-200">Direct Host Payout</span>
          </div>
        </div>

        {/* Stay Details */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-charcoal-500 mb-1">
              <span className="flex items-center gap-1 text-forest-700 font-medium">
                <MapPin className="w-3.5 h-3.5 text-forest-600" />
                {stay.locality}, {stay.district}
              </span>
              <span>•</span>
              <span>{checkIn} to {checkOut}</span>
              <span>•</span>
              <span>{travellersCount} {travellersCount === 1 ? 'guest' : 'guests'}</span>
            </div>

            <h3 className="text-xl md:text-2xl font-serif font-bold text-charcoal-900 leading-tight">
              {stay.name}
            </h3>

            <p className="mt-2 text-xs md:text-sm text-charcoal-600 line-clamp-3 leading-relaxed">
              {stay.description}
            </p>

            {/* Amenities */}
            {stay.amenities && stay.amenities.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {stay.amenities.slice(0, 6).map((amenity, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] px-2.5 py-0.5 rounded-md bg-sand-100 text-charcoal-700 font-medium"
                  >
                    ✓ {amenity}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Pricing & CTA */}
          <div className="mt-6 pt-4 border-t border-sand-200">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs text-charcoal-500">Nightly Rate</div>
                <div className="text-2xl font-serif font-bold text-forest-800">
                  ₹{pricePerNight.toLocaleString('en-IN')}{' '}
                  <span className="text-xs font-normal text-charcoal-500">/ night</span>
                </div>
                <div className="text-[11px] text-charcoal-500 mt-0.5">
                  ₹{totalCost.toLocaleString('en-IN')} for {nights} nights (incl. 5% Van Panchayat & 5% Tourism Tax)
                </div>
              </div>

              <Button
                variant="primary"
                size="md"
                onClick={() => onBook(stay)}
                className="rounded-xl px-6 py-3 font-semibold shadow-md hover:shadow-lg transition-all"
              >
                <span>Book This Homestay</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
