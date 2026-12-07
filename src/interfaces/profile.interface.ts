/** The signed-in user's profile, as served by the profile API. */
export interface Profile {
  id: string;
  name: string;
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
}
