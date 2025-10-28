import { Button } from "@/components/ui/button";
import { FaFacebook, FaXTwitter, FaPinterest } from "react-icons/fa6";
import { Share2 } from "lucide-react";

interface ShareButtonsProps {
  title: string;
  description: string;
  url?: string;
}

export function ShareButtons({ title, description, url }: ShareButtonsProps) {
  const shareUrl = url || window.location.href;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title);
  const encodedDescription = encodeURIComponent(description);

  const shareLinks = [
    {
      name: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: FaFacebook,
      color: "hover:text-[#1877F2]",
    },
    {
      name: "X (Twitter)",
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
      icon: FaXTwitter,
      color: "hover:text-foreground",
    },
    {
      name: "Pinterest",
      href: `https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedDescription}`,
      icon: FaPinterest,
      color: "hover:text-[#E60023]",
    },
  ];

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: description,
          url: shareUrl,
        });
      } catch (err) {
        // User cancelled or error occurred
      }
    }
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground mr-2">Share:</span>
      
      {shareLinks.map((social) => (
        <Button
          key={social.name}
          variant="ghost"
          size="icon"
          className={`h-8 w-8 ${social.color}`}
          onClick={() => window.open(social.href, '_blank', 'width=600,height=400')}
          aria-label={`Share on ${social.name}`}
          data-testid={`button-share-${social.name.toLowerCase().replace(/\s/g, '-')}`}
        >
          <social.icon className="w-4 h-4" />
        </Button>
      ))}

      {typeof navigator !== 'undefined' && 'share' in navigator && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={handleNativeShare}
          aria-label="Share"
          data-testid="button-share-native"
        >
          <Share2 className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
}
