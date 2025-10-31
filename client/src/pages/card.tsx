import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, Mail, ExternalLink, Download } from "lucide-react";
import { FaFacebook, FaInstagram, FaPinterest, FaTiktok } from "react-icons/fa6";
import { FaXTwitter } from "react-icons/fa6";

export default function DigitalCard() {
  const handleDownload = () => {
    const vcard = `BEGIN:VCARD
VERSION:3.0
FN:Moe Dominguez
TITLE:Founder, Lovebirds
EMAIL:connect@lovebirds.agency
URL:https://lovebirds.agency
END:VCARD`;
    
    const blob = new Blob([vcard], { type: 'text/vcard' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'moe-dominguez-lovebirds.vcf';
    link.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-rose-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 text-center space-y-6">
        {/* Logo/Icon */}
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center">
            <Heart className="w-10 h-10 text-white fill-white" />
          </div>
        </div>

        {/* Name & Title */}
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-name">Moe Dominguez</h1>
          <p className="text-lg text-muted-foreground" data-testid="text-title">Founder</p>
          <p className="text-sm text-muted-foreground font-medium" data-testid="text-organization">Lovebirds</p>
        </div>

        {/* Catchy Phrase */}
        <div className="py-4">
          <p className="text-xl font-semibold text-primary italic" data-testid="text-tagline-main">
            "Making every date night unforgettable"
          </p>
          <p className="text-sm text-muted-foreground mt-2" data-testid="text-tagline-sub">
            Join us in creating magical moments for couples everywhere
          </p>
        </div>

        {/* Contact Button */}
        <Button 
          className="w-full" 
          size="lg"
          asChild
          data-testid="button-email-contact"
        >
          <a href="mailto:connect@lovebirds.agency">
            <Mail className="w-4 h-4 mr-2" />
            connect@lovebirds.agency
          </a>
        </Button>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <Button 
            variant="outline" 
            asChild
            data-testid="button-visit-app"
          >
            <a href="/">
              <ExternalLink className="w-4 h-4 mr-2" />
              Visit App
            </a>
          </Button>
          <Button 
            variant="outline"
            onClick={handleDownload}
            data-testid="button-save-contact"
          >
            <Download className="w-4 h-4 mr-2" />
            Save Contact
          </Button>
        </div>

        {/* Social Links */}
        <div className="pt-4 border-t">
          <p className="text-xs text-muted-foreground mb-3">Follow Us</p>
          <div className="flex justify-center gap-4">
            <a 
              href="https://facebook.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-testid="link-facebook"
              aria-label="Facebook"
            >
              <FaFacebook className="w-6 h-6" />
            </a>
            <a 
              href="https://instagram.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-testid="link-instagram"
              aria-label="Instagram"
            >
              <FaInstagram className="w-6 h-6" />
            </a>
            <a 
              href="https://x.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-testid="link-x"
              aria-label="X (Twitter)"
            >
              <FaXTwitter className="w-6 h-6" />
            </a>
            <a 
              href="https://pinterest.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-testid="link-pinterest"
              aria-label="Pinterest"
            >
              <FaPinterest className="w-6 h-6" />
            </a>
            <a 
              href="https://tiktok.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-testid="link-tiktok"
              aria-label="TikTok"
            >
              <FaTiktok className="w-6 h-6" />
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="text-xs text-muted-foreground pt-4">
          Discover amazing date night experiences at
          <br />
          <a href="/" className="text-primary hover:underline" data-testid="link-footer-home">lovebirds.agency</a>
        </div>
      </Card>
    </div>
  );
}
