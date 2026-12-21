/** The signed-in user's profile, as served by the profile API. */
export interface Profile {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  handle?: string;
  field: string;
  availability: string;
  /** Profile completion percentage (0–100). */
  completion: number;
  bio: string;
  email: string;
  status: string;
  avatarUrl: string;
  coverUrl: string;
  timezone: string;
  homeLocation: string;
  currentLocation: string;
  /** ISO date (YYYY-MM-DD) or empty. */
  birthday: string;
}

/** Fields the user can edit from the Edit Profile dialog (profiles table columns). */
export interface ProfileUpdate {
  firstName?: string;
  lastName?: string;
  bio?: string;
  timezone?: string;
  homeLocation?: string;
  currentLocation?: string;
  birthday?: string;
}
