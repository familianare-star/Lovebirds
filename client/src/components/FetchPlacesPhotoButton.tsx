import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Image, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useGooglePlacesPhoto } from "@/hooks/useGooglePlacesPhoto";
import { useToast } from "@/hooks/use-toast";

interface FetchPlacesPhotoButtonProps {
  businessName: string;
  address: string;
  onPhotoSelected: (photoUrl: string) => void;
  size?: "default" | "sm" | "lg" | "icon";
  variant?: "default" | "outline" | "ghost" | "secondary";
  disabled?: boolean;
  usePublicEndpoint?: boolean; // Set to true for public pages like /suggest
}

export function FetchPlacesPhotoButton({
  businessName,
  address,
  onPhotoSelected,
  size = "sm",
  variant = "outline",
  disabled = false,
  usePublicEndpoint = false,
}: FetchPlacesPhotoButtonProps) {
  const [showPreview, setShowPreview] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string | null>(null);
  const { toast } = useToast();
  const { fetchPhotoAsync, isLoading, reset } = useGooglePlacesPhoto({ usePublicEndpoint });

  const handleFetchPhoto = async () => {
    if (!businessName || !address) {
      toast({
        title: "Missing Information",
        description: "Business name and address are required",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log('🔍 Fetching photos for:', { businessName, address });
      const result = await fetchPhotoAsync({ businessName, address });
      console.log('📸 Fetch result:', result);
      
      if (result && result.photoUrls && result.photoUrls.length > 0) {
        setPreviewUrls(result.photoUrls);
        setSelectedPhotoUrl(result.photoUrls[0]); // Pre-select the first photo
        setShowPreview(true);
      } else {
        console.warn('⚠️ No photo URLs in result:', result);
        toast({
          title: "No Photos Found",
          description: "Could not find any photos for this business on Google Places",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('❌ Error fetching photos:', error);
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch photos";
      toast({
        title: "Error",
        description: errorMessage.includes("GOOGLE_PLACES_API_KEY")
          ? "Google Places API is not configured"
          : errorMessage.includes("401")
          ? "Please log in as admin to use this feature"
          : errorMessage,
        variant: "destructive",
      });
    }
  };

  const handleUsePhoto = () => {
    if (selectedPhotoUrl) {
      onPhotoSelected(selectedPhotoUrl);
      setShowPreview(false);
      setPreviewUrls([]);
      setSelectedPhotoUrl(null);
      reset();
    }
  };

  const handleCancel = () => {
    setShowPreview(false);
    setPreviewUrls([]);
    setSelectedPhotoUrl(null);
    reset();
  };

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleFetchPhoto}
        disabled={disabled || isLoading || !businessName || !address}
        data-testid="button-fetch-google-photo"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Fetching...
          </>
        ) : (
          <>
            <Image className="w-4 h-4 mr-2" />
            Fetch from Google
          </>
        )}
      </Button>

      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-3xl" data-testid="dialog-photo-preview">
          <DialogHeader>
            <DialogTitle>Choose a Photo from Google Places</DialogTitle>
            <DialogDescription>
              {previewUrls.length} photo{previewUrls.length > 1 ? 's' : ''} found for {businessName}. Click to select, then use your choice.
            </DialogDescription>
          </DialogHeader>

          {previewUrls.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {previewUrls.map((url, index) => (
                <div
                  key={index}
                  onClick={() => setSelectedPhotoUrl(url)}
                  className={`relative cursor-pointer rounded-lg overflow-hidden border-2 transition-all ${
                    selectedPhotoUrl === url
                      ? 'border-primary ring-2 ring-primary ring-offset-2'
                      : 'border-border hover:border-primary/50'
                  }`}
                  data-testid={`photo-option-${index}`}
                >
                  <img
                    src={url}
                    alt={`${businessName} option ${index + 1}`}
                    className="w-full h-48 object-cover"
                  />
                  {selectedPhotoUrl === url && (
                    <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
                      ✓
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={handleCancel}
              data-testid="button-cancel-photo"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUsePhoto}
              disabled={!selectedPhotoUrl}
              data-testid="button-use-photo"
            >
              Use Selected Photo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
