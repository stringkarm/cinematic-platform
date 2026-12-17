import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Box, Grid, RotateCcw, Eye, Info } from 'lucide-react';
import { apiFetch } from '../api/client';
import { Seat, Showtime } from '../types';
import { useReservationStore } from '../store/useReservationStore';
import { CinemaTheater3D } from '../components/three/CinemaTheater3D';
import { SeatPreviewPanel } from '../components/three/SeatPreviewPanel';
import { WebGLErrorBoundary } from '../components/three/WebGLErrorBoundary';
import { SeatMap2D } from '../components/SeatMap2D';
import { ReservationSummary } from '../components/ReservationSummary';
import { Reveal } from '../components/MotionFX';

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
  const priceByCategory = (name: string, fallback: number) =>
    seats.find((s) => s.category_name === name)?.price ?? fallback;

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
        <div className="glass-card h-[600px] animate-pulse rounded-[2rem]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px]">
        {/* Top Bar */}
        <Reveal>
        <div className="glass-panel mb-5 flex flex-col gap-4 rounded-[2rem] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative z-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E50914]">
              Step 2 · Interactive Theater
            </p>
            <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
              {activeShowtime.movie_title} — Theater {activeShowtime.theater_number} ({activeShowtime.format})
            </h1>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3">
            {/* Toggle Pill with sliding liquid indicator */}
            <div className="glass-pill inline-flex rounded-full p-1">
              <button
                onClick={() => setViewMode('2d')}
                className={`relative flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === '2d' ? 'text-white' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {viewMode === '2d' && (
                  <motion.span
                    layoutId="seat-view-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] shadow-lg shadow-[#E50914]/35"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <Grid className="h-3.5 w-3.5" />
                  2D Seat Map
                </span>
              </button>
              <button
                onClick={() => setViewMode('3d')}
                className={`relative flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === '3d' ? 'text-white' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {viewMode === '3d' && (
                  <motion.span
                    layoutId="seat-view-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#E50914] to-[#FF4048] shadow-lg shadow-[#E50914]/35"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <Box className="h-3.5 w-3.5" />
                  3D Theater View
                </span>
              </button>
            </div>

            {viewMode === '3d' && (
              <motion.button
                whileHover={{ scale: 1.05, y: -1 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                onClick={() => triggerCameraReset()}
                className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-zinc-200 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Camera
              </motion.button>
            )}
          </div>
        </div>
        </Reveal>

        {/* Color Legend */}
        <div className="glass-panel mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-full px-5 py-3 text-xs text-zinc-200">
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full bg-[#64748B]" /> Standard (₱{priceByCategory('Standard', 250)})
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full bg-[#38BDF8]" /> Premium (₱{priceByCategory('Premium', 300)})
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full bg-[#D6A84F]" /> VIP (₱{priceByCategory('VIP', 400)})
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full bg-[#EC4899]" /> Couple (₱{priceByCategory('Couple', 750)})
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full bg-[#E50914]" /> Selected
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full bg-[#333640]" /> Occupied
          </span>
          <span className="ml-auto hidden lg:flex items-center gap-1.5 text-zinc-400">
            <Info className="h-3.5 w-3.5 text-[#E50914]" />
            Drag to orbit · Scroll to zoom · Click a seat to select &amp; preview its screen view
          </span>
        </div>

        {/* Main Split Layout */}
        <Reveal delay={0.06}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 xl:col-span-9">
            {viewMode === '3d' ? (
              <div className="glass-panel relative h-[580px] sm:h-[650px] w-full overflow-hidden rounded-[2rem]">
                <WebGLErrorBoundary
                  fallback={
                    <div className="p-4">
                      <div className="mb-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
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
                    backdropUrl={activeShowtime.backdrop_url}
                    onSeatClick={handleSeatClick3D}
                  />
                </WebGLErrorBoundary>

                <div className="glass-pill pointer-events-none absolute top-4 left-4 rounded-full px-4 py-2 text-xs text-zinc-200">
                  {previewSeat ? (
                    <span className="flex items-center gap-2 font-bold text-white">
                      <Eye className="h-4 w-4 text-[#E50914]" />
                      Viewing Screen from Seat {previewSeat.seat_code}
                    </span>
                  ) : (
                    <span>Click any seat to inspect &amp; preview its viewing angle</span>
                  )}
                </div>

                <AnimatePresence>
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
                </AnimatePresence>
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
        </Reveal>
      </div>
    </div>
  );
};
