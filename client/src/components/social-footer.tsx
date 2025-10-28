import { FaFacebook, FaInstagram, FaXTwitter, FaPinterest, FaTiktok } from "react-icons/fa6";

export function SocialFooter() {
  // These are placeholder social media links - replace with your actual social media URLs
  const socialLinks = [
    {
      name: "Facebook",
      href: "https://facebook.com/lovebirds",
      icon: FaFacebook,
      color: "hover:text-[#1877F2]",
    },
    {
      name: "Instagram",
      href: "https://instagram.com/lovebirds",
      icon: FaInstagram,
      color: "hover:text-[#E4405F]",
    },
    {
      name: "X (Twitter)",
      href: "https://twitter.com/lovebirds",
      icon: FaXTwitter,
      color: "hover:text-foreground",
    },
    {
      name: "Pinterest",
      href: "https://pinterest.com/lovebirds",
      icon: FaPinterest,
      color: "hover:text-[#E60023]",
    },
    {
      name: "TikTok",
      href: "https://tiktok.com/@lovebirds",
      icon: FaTiktok,
      color: "hover:text-foreground",
    },
  ];

  return (
    <footer className="border-t border-border bg-background mt-auto">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-4">
            {socialLinks.map((social) => (
              <a
                key={social.name}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`text-muted-foreground transition-colors ${social.color}`}
                aria-label={social.name}
                data-testid={`link-social-${social.name.toLowerCase().replace(/\s/g, '-')}`}
              >
                <social.icon className="w-6 h-6" />
              </a>
            ))}
          </div>
          <p className="text-sm text-muted-foreground text-center">
            © {new Date().getFullYear()} Lovebirds. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
