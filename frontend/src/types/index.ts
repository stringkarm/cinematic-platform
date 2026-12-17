export type StaffPermission = 'analytics' | 'movies' | 'showtimes' | 'reservations' | 'cinemas';
export type UserRole = 'customer' | 'admin' | 'staff';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  contactNumber?: string;
  jobTitle?: string;
  permissions?: StaffPermission[];
  isActive?: boolean;
  createdAt?: string;
}

export interface Movie {
  id: number;
  title: string;
  synopsis: string;
  genre: string;
  duration_minutes: number;
  age_rating: string;
  rating: number;
  ticket_price?: number;
  release_date: string;
  status: 'now_showing' | 'coming_soon' | 'archived';
  is_featured: number | boolean;
  director: string;
  cast_list: string;
  poster_url: string;
  backdrop_url: string;
  trailer_url: string;
  reviews?: MovieReview[];
}

export interface MovieReview {
  id: number;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface Theater {
  id: number;
  branch_id: number;
  name: string;
  theater_number: number;
  format: '2D' | '3D' | 'IMAX' | '4DX';
  total_rows: number;
  seats_per_row: number;
  screen_width: number;
}

export interface CinemaBranch {
  id: number;
  name: string;
  city: string;
  address: string;
  phone: string;
  amenities: string;
  image_url: string;
  theaters: Theater[];
}

export interface Showtime {
  id: number;
  movie_id: number;
  theater_id: number;
  screening_date: string;
  start_time: string;
  end_time: string;
  format: '2D' | '3D' | 'IMAX' | '4DX';
  base_price_multiplier: number;
  status: string;
  theater_name: string;
  theater_number: number;
  total_rows: number;
  seats_per_row: number;
  screen_width: number;
  branch_id: number;
  branch_name: string;
  branch_city: string;
  branch_address?: string;
  movie_title?: string;
  ticket_price?: number;
  poster_url?: string;
  backdrop_url?: string;
  duration_minutes?: number;
  genre?: string;
  age_rating?: string;
  total_seats?: number;
  occupied_seats?: number;
}

export type SeatStatus = 'available' | 'occupied' | 'temporarily_reserved';

export interface Seat {
  id: number;
  seat_code: string;
  row_label: string;
  seat_number: number;
  pos_x: number;
  pos_y: number;
  pos_z: number;
  is_active: number | boolean;
  category_id: number;
  category_name: 'Standard' | 'Premium' | 'VIP' | 'Couple' | string;
  price: number;
  color_hex: string;
  status: SeatStatus;
}

export interface SeatCategory {
  id: number;
  name: string;
  price: number;
  color_hex: string;
  description?: string;
}

export interface ReservationSeatItem {
  seat_code: string;
  row_label?: string;
  seat_number?: number;
  category_name: string;
  price_paid?: number;
}

export interface Reservation {
  id: number;
  reference_code: string;
  showtime_id: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  subtotal: number;
  booking_fee: number;
  total_amount: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  qr_payload: string;
  created_at: string;
  movie_title: string;
  poster_url?: string;
  genre?: string;
  duration_minutes?: number;
  screening_date: string;
  start_time: string;
  format: string;
  theater_name: string;
  theater_number?: number;
  branch_name: string;
  branch_city?: string;
  branch_address?: string;
  seats: ReservationSeatItem[];
}
