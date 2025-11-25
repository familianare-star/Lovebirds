import { Star } from 'lucide-react';

type Props = {
  rating: number;
  editable?: boolean;
  onChange?: (rating: number) => void;
  size?: number;
};

export const RatingStars = ({ rating, editable, onChange, size = 20 }: Props) => {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(value => (
        <button
          key={value}
          type="button"
          data-testid={`rating-${value}`}
          className="focus:outline-none"
          onClick={() => editable && onChange?.(value)}
        >
          <Star
            className="transition"
            style={{ width: size, height: size }}
            fill={value <= rating ? '#fbbf24' : 'transparent'}
            stroke={value <= rating ? '#fbbf24' : '#d1d5db'}
          />
        </button>
      ))}
    </div>
  );
};
