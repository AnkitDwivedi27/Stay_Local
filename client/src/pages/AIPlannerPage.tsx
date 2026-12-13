import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  Compass,
  Bookmark,
  Loader2,
  TreePine,
  ShieldCheck,
  AlertCircle,
  LogIn,
} from 'lucide-react';
import {
  GenerateTripPayload,
  AIItineraryRecord,
  AccommodationRecord,
  ExperienceRecord,
} from '../types';
import { apiService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { TripPlannerForm } from '../components/planner/TripPlannerForm';
import { ItineraryOverviewCard } from '../components/planner/ItineraryOverviewCard';
import { DayWiseScheduleCard } from '../components/planner/DayWiseScheduleCard';
import { RecommendedStayCard } from '../components/planner/RecommendedStayCard';
import { RecommendedExperiencesSection } from '../components/planner/RecommendedExperiencesSection';
import { AuthoritativeBudgetCard } from '../components/planner/AuthoritativeBudgetCard';
import { ConversationalModificationPanel } from '../components/planner/ConversationalModificationPanel';
import { MyItinerariesDrawer } from '../components/planner/MyItinerariesDrawer';
import { BookingModal } from '../components/booking/BookingModal';
import { Button } from '../components/ui/Button';

export const AIPlannerPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const destinationParam = searchParams.get('destination') || undefined;

  // Primary Page States
  const [currentItinerary, setCurrentItinerary] = useState<AIItineraryRecord | null>(null);
  const [enrichedStay, setEnrichedStay] = useState<AccommodationRecord | null>(null);
  const [enrichedExperiences, setEnrichedExperiences] = useState<ExperienceRecord[]>([]);

  // UI States
  const [isGenerating, setIsGenerating] = useState(false);
  const [isModifying, setIsModifying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [modificationError, setModificationError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  // Modals & Drawers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bookingModalStay, setBookingModalStay] = useState<AccommodationRecord | null>(null);

  // Loading Step Text rotator
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const loadingMessages = [
    'Retrieving verified homestays and real-time bed inventories...',
    'Evaluating seasonal Himalayan trail conditions and altitude safety...',
    'Aligning activities with Van Panchayat forest conservation guidelines...',
    'Synthesizing day-by-day balanced rhythm & scenic vistas...',
    'Computing authoritative community-first budget in INR...',
  ];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGenerating) {
      interval = setInterval(() => {
        setLoadingTextIndex((prev) => (prev + 1) % loadingMessages.length);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [isGenerating, loadingMessages.length]);

  // Load detailed enriched stay and experiences when itinerary changes
  const enrichItineraryData = async (itinerary: AIItineraryRecord) => {
    try {
      if (itinerary.recommendedStayIds && itinerary.recommendedStayIds.length > 0) {
        const stayId = itinerary.recommendedStayIds[0];
        const stay = await apiService.getStayById(stayId);
        setEnrichedStay(stay);
      } else {
        setEnrichedStay(null);
      }

      if (itinerary.recommendedExperienceIds && itinerary.recommendedExperienceIds.length > 0) {
        const allExperiences = await apiService.getExperiences();
        const matched = allExperiences.filter((e) =>
          itinerary.recommendedExperienceIds.includes(e.id)
        );
        setEnrichedExperiences(matched);
      } else {
        setEnrichedExperiences([]);
      }
    } catch (err) {
      console.warn('Could not enrich stay or experiences:', err);
    }
  };

  const handleGenerate = async (payload: GenerateTripPayload) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/planner' } } });
      return;
    }

    setIsGenerating(true);
    setPageError(null);
    try {
      const generated = await apiService.generateTrip(payload);
      setCurrentItinerary(generated);
      await enrichItineraryData(generated);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setPageError(err.message || 'Failed to generate itinerary. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleChatModify = async (message: string) => {
    if (!currentItinerary) return;
    setIsModifying(true);
    setModificationError(null);
    try {
      const updated = await apiService.chatModifyTrip(currentItinerary.id, message);
      setCurrentItinerary(updated);
      await enrichItineraryData(updated);
    } catch (err: any) {
      setModificationError(err.message || 'Failed to revise itinerary. Please try again.');
    } finally {
      setIsModifying(false);
    }
  };

  const handleSaveItinerary = async () => {
    if (!currentItinerary) return;
    setIsSaving(true);
    try {
      const saved = await apiService.updateItinerary(currentItinerary.id, {
        status: 'saved',
      });
      setCurrentItinerary(saved);
      alert('Trip saved to your StayLocal profile!');
    } catch (err: any) {
      alert(err.message || 'Failed to save trip.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectSavedItinerary = async (itinerary: AIItineraryRecord) => {
    setCurrentItinerary(itinerary);
    await enrichItineraryData(itinerary);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-sand-50/50 pb-20">
      {/* Top Himalayan Banner */}
      <section className="relative bg-gradient-to-b from-forest-900 via-forest-800 to-forest-900 text-white pt-16 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden shadow-md">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
        
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-forest-300 text-xs font-semibold uppercase tracking-wider">
              <TreePine className="w-4 h-4" />
              <span>StayLocal Himalayan Intelligence</span>
            </div>

            {isAuthenticated && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDrawerOpen(true)}
                className="bg-white/10 hover:bg-white/20 border-white/20 text-white text-xs rounded-xl"
              >
                <Bookmark className="w-3.5 h-3.5 mr-1.5" />
                My Saved Trips
              </Button>
            )}
          </div>

          <div className="mt-4 max-w-3xl">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-white tracking-tight leading-tight">
              AI Himalayan Travel Planner
            </h1>
            <p className="mt-3 text-forest-100 text-sm sm:text-base leading-relaxed">
              Curate personalized, database-grounded Himalayan itineraries in seconds.
              Powered strictly by verified Uttarakhand homestays, licensed local guides,
              authentic artisan guilds and real-time bed inventories.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-forest-200">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-forest-300" />
              100% Verified Homestays Only
            </span>
            <span className="hidden sm:inline">•</span>
            <span className="flex items-center gap-1.5">
              <TreePine className="w-4 h-4 text-forest-300" />
              Van Panchayat 5% Forest Fund Built-in
            </span>
            <span className="hidden sm:inline">•</span>
            <span className="flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-forest-300" />
              Zero Hallucinated Listings
            </span>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        {pageError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-red-700 text-sm shadow-md">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{pageError}</span>
          </div>
        )}

        {/* Not Logged In Banner */}
        {!isAuthenticated && (
          <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-amber-900 text-xs sm:text-sm shadow-sm">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>
                Log in to generate, customize and save your personalized Himalayan itinerary to your account.
              </span>
            </div>
            <Link
              to="/login"
              state={{ from: { pathname: '/planner' } }}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl font-semibold text-xs transition-colors shadow-xs"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </Link>
          </div>
        )}

        {/* Generating Loading State */}
        {isGenerating && (
          <div className="bg-white rounded-3xl p-10 md:p-16 shadow-xl border border-sand-200 text-center">
            <div className="w-16 h-16 rounded-3xl bg-forest-100 flex items-center justify-center mx-auto text-forest-700 mb-6 shadow-inner animate-bounce">
              <Sparkles className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-charcoal-900">
              Synthesizing Your Himalayan Journey
            </h2>
            <p className="mt-3 text-sm md:text-base text-forest-800 font-medium max-w-md mx-auto min-h-[48px] transition-all">
              {loadingMessages[loadingTextIndex]}
            </p>
            <div className="mt-6 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-forest-700" />
            </div>
            <p className="mt-6 text-xs text-charcoal-400">
              Querying live database records • Validating bed capacities • Computing authoritative tariffs
            </p>
          </div>
        )}

        {/* State A: Trip Planning Form */}
        {!isGenerating && !currentItinerary && (
          <TripPlannerForm
            onSubmit={handleGenerate}
            isLoading={isGenerating}
            preselectedDestinationId={destinationParam}
          />
        )}

        {/* State B: Generated Itinerary View */}
        {!isGenerating && currentItinerary && (
          <div className="space-y-8">
            {/* Overview Card */}
            <ItineraryOverviewCard
              itinerary={currentItinerary}
              onReset={() => setCurrentItinerary(null)}
              onSave={handleSaveItinerary}
              isSaving={isSaving}
            />

            {/* Layout: Main Details (Left) + Interactive Chat (Right on desktop) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Itinerary, Stays, Experiences, Authoritative Budget */}
              <div className="lg:col-span-7 space-y-8">
                {/* Day-by-Day Schedule */}
                <DayWiseScheduleCard days={currentItinerary.days} />

                {/* Recommended Homestay Card */}
                {enrichedStay && (
                  <RecommendedStayCard
                    stay={enrichedStay}
                    checkIn={currentItinerary.startDate}
                    checkOut={currentItinerary.endDate}
                    nights={Math.max(1, currentItinerary.durationDays - 1)}
                    travellersCount={currentItinerary.travellers.total}
                    onBook={(stay) => setBookingModalStay(stay)}
                  />
                )}

                {/* Experiences & Local Crafts Section */}
                <RecommendedExperiencesSection
                  experiences={enrichedExperiences}
                  activityBreakdown={currentItinerary.budgetBreakdown.activities.breakdown}
                />

                {/* Authoritative Budget Breakdown */}
                <AuthoritativeBudgetCard budget={currentItinerary.budgetBreakdown} />
              </div>

              {/* Right Column: Conversational Modification Panel */}
              <div className="lg:col-span-5 sticky top-20">
                <ConversationalModificationPanel
                  history={currentItinerary.conversationHistory}
                  currentVersion={currentItinerary.version}
                  onSendMessage={handleChatModify}
                  isModifying={isModifying}
                  modificationError={modificationError}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Booking Modal Handoff */}
      {currentItinerary && (
        <BookingModal
          stay={bookingModalStay}
          isOpen={Boolean(bookingModalStay)}
          onClose={() => setBookingModalStay(null)}
          initialCheckIn={
            currentItinerary.startDate
              ? `${currentItinerary.startDate}T12:00:00`
              : undefined
          }
          initialCheckOut={
            currentItinerary.endDate
              ? `${currentItinerary.endDate}T10:00:00`
              : undefined
          }
          initialBeds={currentItinerary.travellers.total}
          onBookingSuccess={() => {
            alert('Booking created successfully! Check your My Bookings tab.');
            setBookingModalStay(null);
          }}
        />
      )}

      {/* My Saved Itineraries Drawer */}
      <MyItinerariesDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSelectItinerary={handleSelectSavedItinerary}
      />
    </div>
  );
};
