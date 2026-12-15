import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Box, Grid, RotateCcw, Eye, Info } from 'lucide-react';
import { apiFetch } from '../api/client';
import { Seat, Showtime } from '../types';
import { useReservationStore } from '../store/useReservationStore';
import { CinemaTheater3D } from '../components/three/CinemaTheater3D';
import { SeatPreviewPanel } from '../components/three/SeatPreviewPanel';
import { WebGLErrorBoundary } from '../components/three/WebGLErrorBoundary';
import { SeatMap2D } from '../components/SeatMap2D';
import { ReservationSummary } from '../components/ReservationSummary';

export const SeatSelectionPage: React.FC = () => {
  const { showtimeId } = useParams();
  const navigate = useNavigate();

  const {
    selectedShowtime,
    setSelectedShowtime,
    selectedSeats,
    toggleSeat,
    removeSeat,
    clearSeats,
    viewMode,
    setViewMode,
    previewSeat,
    setPreviewSeat,
    cameraResetTrigger,
    triggerCameraReset,
    addToast,
  } = useReservationStore();

  // Seat currently highlighted in the "View From This Seat" card (even before locking camera)
  const [inspectedSeat, setInspectedSeat] = useState<Seat | null>(null);

  const { data: showtimeData, isLoading: loadingShowtime } = useQuery<Showtime>({
    queryKey: ['showtime-detail', showtimeId],
    queryFn: () => apiFetch(`/showtimes/${showtimeId}`),
    enabled: Boolean(showtimeId),
  });

  const { data: seats = [], isLoading: loadingSeats } = useQuery<Seat[]>({
    queryKey: ['showtime-seats', showtimeId],
    queryFn: () => apiFetch(`/showtimes/${showtimeId}/seats`),
    enabled: Boolean(showtimeId),
    refetchInterval: 15000,
  });

  useEffect(() => {
    if (showtimeData) {
      setSelectedShowtime(showtimeData);
    }
  }, [showtimeData, setSelectedShowtime]);

  const activeShowtime = showtimeData || selectedShowtime;
  const selectedSeatIds = selectedSeats.map((s) => s.id);

  const handleSeatClick3D = (seat: Seat) => {
    setInspectedSeat(seat);
    if (seat.status === 'available') {
      toggleSeat(seat);
    } else {
      addToast('error', `Seat ${seat.seat_code} is already ${seat.status}.`);
    }
  };

  const handleSeatClick2D = (seat: Seat) => {
    setInspectedSeat(seat);
    toggleSeat(seat);
  };

  if (loadingShowtime || loadingSeats || !activeShowtime) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <div className="h-[600px] animate-pulse rounded-2xl bg-[#181B24]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#08090D] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px]">
        {/* Top Bar: Title + 2D/3D Toggle + Legend */}
        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#11131A] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E50914]">
              Step 2 · Interactive Theater
            </p>
            <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
              {activeShowtime.movie_title} — Theater {activeShowtime.theater_number} ({activeShowtime.format})
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Toggle */}
            <div className="inline-flex rounded-xl border border-white/10 bg-[#08090D] p-1">
              <button
                onClick={() => setViewMode('2d')}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  viewMode === '2d' ? 'bg-[#E50914] text-white shadow' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Grid className="h-3.5 w-3.5" />
                2D Seat Map
              </button>
              <button
                onClick={() => setViewMode('3d')}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  viewMode === '3d' ? 'bg-[#E50914] text-white shadow' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                3D Theater View
              </button>
            </div>

            {viewMode === '3d' && (
              <button
                onClick={() => {
                  triggerCameraReset();
                }}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#181B24] px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Camera
              </button>
            )}
          </div>
        </div>

        {/* Color Legend */}
        <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-white/10 bg-[#11131A]/70 px-4 py-2.5 text-xs text-zinc-300">
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded bg-[#64748B]" /> Standard (₱250)
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded bg-[#38BDF8]" /> Premium (₱300)
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded bg-[#D6A84F]" /> VIP (₱400)
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded bg-[#EC4899]" /> Couple (₱750)
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded bg-[#E50914]" /> Selected
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded bg-[#333640]" /> Occupied
          </span>
          <span className="ml-auto hidden lg:flex items-center gap-1.5 text-zinc-400">
            <Info className="h-3.5 w-3.5 text-[#E50914]" />
            Drag to orbit · Scroll to zoom · Click a seat to select &amp; preview its exact screen view
          </span>
        </div>

        {/* Main Split Layout: Theater / 2D Map + Live Summary */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 8 cols: 3D Theater or 2D Map */}
          <div className="lg:col-span-8 xl:col-span-9">
            {viewMode === '3d' ? (
              <div className="relative h-[580px] sm:h-[650px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#06070B] shadow-2xl">
                <WebGLErrorBoundary
                  fallback={
                    <div className="p-4">
                      <div className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
                        WebGL 3D rendering is unavailable on this device. Switched to interactive 2D Seat Map.
                      </div>
                      <SeatMap2D
                        seats={seats}
                        selectedSeatIds={selectedSeatIds}
                        inspectedSeatId={inspectedSeat?.id}
                        onSeatClick={handleSeatClick2D}
                      />
                    </div>
                  }
                >
                  <CinemaTheater3D
                    seats={seats}
                    selectedSeatIds={selectedSeatIds}
                    previewSeat={previewSeat}
                    resetTrigger={cameraResetTrigger}
                    movieTitle={activeShowtime.movie_title}
                    format={activeShowtime.format}
                    onSeatClick={handleSeatClick3D}
                  />
                </WebGLErrorBoundary>

                {/* Top-left 3D Controls Hint */}
                <div className="pointer-events-none absolute top-4 left-4 rounded-xl border border-white/10 bg-black/60 px-3.5 py-2 text-xs text-zinc-300 backdrop-blur-md">
                  {previewSeat ? (
                    <span className="flex items-center gap-2 font-semibold text-white">
                      <Eye className="h-4 w-4 text-[#E50914]" />
                      Viewing Screen from Seat {previewSeat.seat_code}
                    </span>
                  ) : (
                    <span>Click any seat to inspect &amp; preview its viewing angle</span>
                  )}
                </div>

                {/* Floating Seat Perspective Preview Panel */}
                {inspectedSeat && (
                  <div className="pointer-events-none absolute bottom-4 right-4 left-4 sm:left-auto z-20 flex justify-end">
                    <SeatPreviewPanel
                      inspectedSeat={inspectedSeat}
                      isPreviewActive={previewSeat?.id === inspectedSeat.id}
                      isSelected={selectedSeatIds.includes(inspectedSeat.id)}
                      onPreviewSeat={() => setPreviewSeat(inspectedSeat)}
                      onReturnToTheater={() => setPreviewSeat(null)}
                      onToggleSelect={() => toggleSeat(inspectedSeat)}
                      onClose={() => {
                        setInspectedSeat(null);
                        setPreviewSeat(null);
                      }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <SeatMap2D
                seats={seats}
                selectedSeatIds={selectedSeatIds}
                inspectedSeatId={inspectedSeat?.id}
                onSeatClick={handleSeatClick2D}
                onPreviewIn3D={(seat) => {
                  setInspectedSeat(seat);
                  setPreviewSeat(seat);
                  setViewMode('3d');
                }}
              />
            )}
          </div>

          {/* Right 4 cols: Live Reservation Summary */}
          <div className="lg:col-span-4 xl:col-span-3">
            <div className="sticky top-24">
              <ReservationSummary
                showtime={activeShowtime}
                selectedSeats={selectedSeats}
                onRemoveSeat={removeSeat}
                onClearSeats={clearSeats}
                onContinue={() => navigate('/checkout')}
                onBack={() => navigate(`/movies/${activeShowtime.movie_id}`)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
