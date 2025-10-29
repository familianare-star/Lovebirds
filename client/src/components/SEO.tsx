import { useEffect } from "react";

interface SEOProps {
  title: string;
  description: string;
  image?: string;
  url?: string;
  type?: "website" | "article";
  schema?: object;
}

export function SEO({ 
  title, 
  description, 
  image = "/og-image.png", 
  url,
  type = "website",
  schema 
}: SEOProps) {
  const fullTitle = title.includes("Lovebirds") ? title : `${title} | Lovebirds`;
  const currentUrl = url || (typeof window !== "undefined" ? window.location.href : "");
  const fullImage = image.startsWith("http") ? image : `${window.location.origin}${image}`;

  useEffect(() => {
    document.title = fullTitle;
    
    const updateMetaTag = (selector: string, content: string, attribute: string = "content") => {
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement("meta");
        const attrName = selector.includes("property") ? "property" : "name";
        const attrValue = selector.replace(/meta\[|\]|property=|name=|"|'/g, "");
        element.setAttribute(attrName, attrValue);
        document.head.appendChild(element);
      }
      element.setAttribute(attribute, content);
    };

    updateMetaTag('meta[name="description"]', description);
    
    updateMetaTag('meta[property="og:title"]', fullTitle);
    updateMetaTag('meta[property="og:description"]', description);
    updateMetaTag('meta[property="og:image"]', fullImage);
    updateMetaTag('meta[property="og:url"]', currentUrl);
    updateMetaTag('meta[property="og:type"]', type);
    updateMetaTag('meta[property="og:site_name"]', "Lovebirds");
    
    updateMetaTag('meta[name="twitter:card"]', "summary_large_image");
    updateMetaTag('meta[name="twitter:title"]', fullTitle);
    updateMetaTag('meta[name="twitter:description"]', description);
    updateMetaTag('meta[name="twitter:image"]', fullImage);
    
    let schemaScript = document.querySelector('script[type="application/ld+json"]');
    if (schema) {
      if (!schemaScript) {
        schemaScript = document.createElement("script");
        schemaScript.setAttribute("type", "application/ld+json");
        document.head.appendChild(schemaScript);
      }
      schemaScript.textContent = JSON.stringify(schema);
    } else if (schemaScript) {
      schemaScript.remove();
    }
  }, [fullTitle, description, fullImage, currentUrl, type, schema]);

  return null;
}
