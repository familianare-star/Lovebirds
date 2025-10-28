import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import type { Category } from "@shared/schema";

interface CategoryPillsProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onCategorySelect: (categoryId: string | null) => void;
}

export function CategoryPills({ categories, selectedCategoryId, onCategorySelect }: CategoryPillsProps) {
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
        {categories.map((category) => (
          <Badge
            key={category.id}
            variant={selectedCategoryId === category.id ? "default" : "secondary"}
            className="cursor-pointer px-4 py-2 hover-elevate active-elevate-2"
            onClick={() => onCategorySelect(category.id)}
            data-testid={`badge-category-filter-${category.id}`}
          >
            {category.name}
          </Badge>
        ))}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
