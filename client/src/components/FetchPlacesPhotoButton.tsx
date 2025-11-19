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
}

export function FetchPlacesPhotoButton({
  businessName,
  address,
  onPhotoSelected,
  size = "sm",
  variant = "outline",
  disabled = false,
}: FetchPlacesPhotoButtonProps) {
  const [showPreview, setShowPreview] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const { toast } = useToast();
  const { fetchPhotoAsync, isLoading, reset } = useGooglePlacesPhoto();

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
      console.log('🔍 Fetching photo for:', { businessName, address });
      const result = await fetchPhotoAsync({ businessName, address });
      console.log('📸 Fetch result:', result);
      
      if (result && result.photoUrl) {
        setPreviewUrl(result.photoUrl);
        setShowPreview(true);
      } else {
        console.warn('⚠️ No photo URL in result:', result);
        toast({
          title: "No Photo Found",
          description: "Could not find a photo for this business on Google Places",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('❌ Error fetching photo:', error);
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch photo";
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
    if (previewUrl) {
      onPhotoSelected(previewUrl);
      setShowPreview(false);
      setPreviewUrl(null);
      reset();
      toast({
        title: "Success",
        description: "Photo from Google Places has been added",
      });
    }
  };

  const handleCancel = () => {
    setShowPreview(false);
    setPreviewUrl(null);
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
        <DialogContent data-testid="dialog-photo-preview">
          <DialogHeader>
            <DialogTitle>Preview Google Places Photo</DialogTitle>
            <DialogDescription>
              Photo found for {businessName}. Use this image?
            </DialogDescription>
          </DialogHeader>

          {previewUrl && (
            <div className="flex justify-center p-4 bg-muted rounded-lg">
              <img
                src={previewUrl}
                alt={`${businessName} from Google Places`}
                className="max-w-full max-h-96 rounded-md object-contain"
                data-testid="img-photo-preview"
              />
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
              data-testid="button-use-photo"
            >
              Use This Photo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
