export interface DashboardStats {
  totalOccasions: number
  publishedCount: number
  draftCount: number
  customCount: number
  mediaCount?: number
}

export interface RecentActivity {
  name: string
  name_vi: string | null
  slug: string
  title: string | null
  publication_status: 'draft' | 'published'
  updated_at: number | null
}

export interface DashboardData {
  stats: DashboardStats
  recentActivities: RecentActivity[]
}