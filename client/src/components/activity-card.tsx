import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, MapPin, Star, ExternalLink, Flag, CheckCircle2, Award } from "lucide-react";
import type { ActivityWithCategory } from "@shared/schema";
import { useState } from "react";
import { formatDistance } from "@/lib/formatDistance";
import { ReportActivityDialog } from "@/components/report-activity-dialog";
import { useLocation } from "wouter";

interface ActivityCardProps {
  activity: ActivityWithCategory & { distance?: number | null };
  isFavorited?: boolean;
  onFavoriteToggle?: (activityId: string) => void;
  onCardClick?: (activityId: string) => void;
}

export function ActivityCard({ activity, isFavorited = false, onFavoriteToggle, onCardClick }: ActivityCardProps) {
  const [imageError, setImageError] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [, setLocation] = useLocation();
  
  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onFavoriteToggle?.(activity.id);
  };

  const handleCardClick = (e: React.MouseEvent) => {
    // Don't navigate if report dialog is open or if click came from Report button
    if (reportDialogOpen) {
      e.stopPropagation();
      return;
    }
    onCardClick?.(activity.id);
  };

  const handleClaimClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLocation(`/claim-business?prospectId=${activity.prospectBusinessId}`);
  };

  // Determine if this is a claimable business (has prospect, not yet partnered)
  const isClaimable = activity.prospectBusinessId && !activity.businessEntityId;
  // Determine if this is a verified partner
  const isVerified = !!activity.businessEntityId;

  return (
    <Card
      className="group overflow-hidden hover-elevate active-elevate-2 cursor-pointer transition-transform duration-200"
      onClick={handleCardClick}
      data-testid={`card-activity-${activity.id}`}
      style={{ pointerEvents: reportDialogOpen ? 'none' : 'auto' }}
    >
      {/* Image Container */}
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {((activity.imageUrls && activity.imageUrls.length > 0) || activity.imageUrl) && !imageError ? (
          <>
            <img
              src={(activity.imageUrls && activity.imageUrls[0]) || activity.imageUrl || ''}
              alt={activity.title}
              className="w-full h-full object-cover"
              onError={() => setImageError(true)}
            />
            {activity.imageUrls && activity.imageUrls.length > 1 && (
              <div className="absolute bottom-2 left-2 bg-background/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-medium">
                +{activity.imageUrls.length - 1} more
              </div>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-muted">
            <Heart className="w-12 h-12 text-muted-foreground/30" />
          </div>
        )}
        
        {/* Badges */}
        <div className="absolute top-2 left-2 flex gap-1 flex-wrap max-w-[calc(100%-4rem)]">
          <Badge variant="secondary" className="bg-background/80 backdrop-blur-sm" data-testid={`badge-category-${activity.id}`}>
            {activity.category.name}
          </Badge>
          {activity.featured && (
            <Badge className="bg-primary text-primary-foreground" data-testid={`badge-featured-${activity.id}`}>
              <Star className="w-3 h-3 mr-1 fill-current" />
              Featured
            </Badge>
          )}
        </div>

        {/* Favorite Button */}
        <Button
          size="icon"
          variant="ghost"
          className={`absolute top-2 right-2 bg-background/80 backdrop-blur-sm hover:bg-background/90 ${
            isFavorited ? 'text-primary' : 'text-muted-foreground'
          }`}
          onClick={handleFavoriteClick}
          data-testid={`button-favorite-${activity.id}`}
        >
          <Heart className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
        </Button>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-6">
        <h3 className="font-serif text-lg sm:text-xl font-medium mb-2 line-clamp-2 break-words" data-testid={`text-title-${activity.id}`}>
          {activity.title}
        </h3>
        
        <div className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
          <MapPin className="w-4 h-4 flex-shrink-0" />
          <span className="break-words" data-testid={`text-location-${activity.id}`}>
            {activity.location}
            {activity.distance !== undefined && activity.distance !== null && (
              <span className="ml-1 text-xs font-medium" data-testid={`text-distance-${activity.id}`}>
                • {formatDistance(activity.distance)}
              </span>
            )}
          </span>
        </div>

        <p className="text-sm text-muted-foreground line-clamp-2 break-words" data-testid={`text-description-${activity.id}`}>
          {activity.description}
        </p>

        {activity.website && (
          <a
            href={activity.website.startsWith('http') ? activity.website : `https://${activity.website}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-sm text-black dark:text-black hover:underline mt-3"
            data-testid={`link-website-${activity.id}`}
          >
            <ExternalLink className="w-3 h-3" />
            <span className="break-all">
              {activity.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
            </span>
          </a>
        )}

        {/* Claim Your Business Button */}
        {isClaimable && (
          <Button
            size="sm"
            variant="outline"
            className="mt-3 border-primary text-primary hover:bg-primary hover:text-primary-foreground"
            onClick={handleClaimClick}
            data-testid={`button-claim-business-${activity.id}`}
          >
            <Award className="w-3 h-3 mr-2" />
            Claim Your Business
          </Button>
        )}

        {/* Verified Partner Badge */}
        {isVerified && (
          <Badge
            variant="secondary"
            className="mt-3 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-100 border-green-200 dark:border-green-800"
            data-testid={`badge-verified-${activity.id}`}
          >
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Verified Partner
          </Badge>
        )}
        
        <Button
          size="sm"
          variant="ghost"
          className="text-xs text-muted-foreground hover:text-foreground mt-3"
          onClick={(e) => {
            e.stopPropagation();
            setReportDialogOpen(true);
          }}
          data-testid={`button-report-${activity.id}`}
        >
          <Flag className="w-3 h-3 mr-1" />
          Report
        </Button>
      </div>

      <ReportActivityDialog 
        activity={activity}
        open={reportDialogOpen}
        onOpenChange={setReportDialogOpen}
      />
    </Card>
  );
}
