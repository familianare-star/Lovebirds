export type UserRole = 'user' | 'admin' | 'partner';
export type ActivityStatus = 'pending' | 'approved' | 'rejected';
export type PriceRange = '$' | '$$' | '$$$' | '$$$$';
export type PackageStatus = 'active' | 'inactive';
export type RedemptionStatus = 'active' | 'redeemed' | 'expired';
export type PartnerTier = 'basic' | 'premium' | 'enterprise';
export type PartnerStatus = 'active' | 'pending' | 'suspended';
export type ProspectSource = 'google_places' | 'manual';
export type ProspectStatus = 'new' | 'contacted' | 'claimed' | 'verified';
export type SuggestionStatus = 'pending' | 'approved' | 'rejected';
export type AchievementType =
  | 'first_review'
  | 'streak_7'
  | 'premium_member'
  | 'mystery_master'
  | 'partner_champion';
