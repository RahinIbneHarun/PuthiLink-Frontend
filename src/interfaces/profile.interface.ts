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
  createdAt?: string;
}

/** Fields the user can edit from the Edit Profile dialog. */
export interface ProfileUpdate {
  firstName?: string;
  lastName?: string;
  bio?: string;
  timezone?: string;
  homeLocation?: string;
  currentLocation?: string;
  birthday?: string;
}

/** GET /users/me/dashboard response payload. */
export interface ProfileDashboard {
  statistics: {
    totalPosts: number;
    totalLikes: number;
    totalFollowers: number;
    totalRequests: number;
  };
  weeklyActivity: {
    day: string;
    date: string;
    count: number;
  }[];
}

/** Query params for GET /users/me/posts. */
export interface ProfilePostsQuery {
  page?: number;
  limit?: number;
  topic?: string;
}

/** Single post summary returned by GET /users/me/posts. */
export interface ProfilePostSummary {
  id: string;
  title: string;
  topic: string;
  createdAt: string;
  likeCount: number;
  commentCount: number;
}

/** Paginated response returned by GET /users/me/posts. */
export interface ProfilePostsResponse {
  topics: string[];
  data: ProfilePostSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
