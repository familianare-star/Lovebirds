import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Package as PackageIcon } from "lucide-react";
import type { Category } from "@shared/schema";

interface CategoryPillsProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onCategorySelect: (categoryId: string | null) => void;
  showPackages?: boolean;
}

const getCategoryColor = (categoryName: string, isSelected: boolean) => {
  const name = categoryName.toLowerCase();
  
  if (!isSelected) {
    return "bg-secondary text-secondary-foreground";
  }
  
  if (name.includes("romantic") || name.includes("love")) {
    return "bg-gradient-to-r from-primary to-pink-500 text-white border-0";
  }
  if (name.includes("adventure") || name.includes("active")) {
    return "bg-gradient-to-r from-orange to-orange-600 text-white border-0";
  }
  if (name.includes("foodie") || name.includes("food") || name.includes("dining")) {
    return "bg-gradient-to-r from-teal to-teal-600 text-white border-0";
  }
  if (name.includes("cultural") || name.includes("art")) {
    return "bg-gradient-to-r from-purple to-purple-600 text-white border-0";
  }
  if (name.includes("relax")) {
    return "bg-gradient-to-r from-blue-500 to-blue-600 text-white border-0";
  }
  
  return "bg-primary text-primary-foreground";
};

export function CategoryPills({ categories, selectedCategoryId, onCategorySelect, showPackages = false }: CategoryPillsProps) {
  const isPackagesSelected = selectedCategoryId === "packages";
  
  return (
    <ScrollArea className="w-full whitespace-nowrap">
      <div className="flex gap-2 pb-2">
        <Badge
          variant={selectedCategoryId === null ? "default" : "secondary"}
          className="cursor-pointer px-4 py-2 hover-elevate active-elevate-2"
          onClick={() => onCategorySelect(null)}
          data-testid="badge-category-all"
        >
          All
        </Badge>
        {categories.map((category) => {
          const isSelected = selectedCategoryId === category.id;
          const colorClass = getCategoryColor(category.name, isSelected);
          
          return (
            <Badge
              key={category.id}
              variant="secondary"
              className={`cursor-pointer px-4 py-2 hover-elevate active-elevate-2 ${colorClass}`}
              onClick={() => onCategorySelect(category.id)}
              data-testid={`badge-category-filter-${category.id}`}
            >
              {category.name}
            </Badge>
          );
        })}
        {showPackages && (
          <Badge
            variant="secondary"
            className={`cursor-pointer px-4 py-2 hover-elevate active-elevate-2 ${
              isPackagesSelected 
                ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0" 
                : "bg-secondary text-secondary-foreground"
            }`}
            onClick={() => onCategorySelect("packages")}
            data-testid="badge-category-packages"
          >
            <PackageIcon className="w-3 h-3 mr-1" />
            Packages
          </Badge>
        )}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
