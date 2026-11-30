import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  size?: number;
}

export default function StarRating({ value, size = 14 }: StarRatingProps) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = value >= n - 0.25;
        return (
          <Star
            key={`star-${n}`}
            size={size}
            className={filled ? 'fill-accent text-accent' : 'text-input'}
          />
        );
      })}
    </div>
  );
}