import { Check } from 'lucide-react';
import { toCategoryKey } from '../utils/thoughtFormatters.js';

export default function ThoughtFilters({
  categories,
  totalCount,
  activeCategory,
  onSelectCategory,
  filterButtonRefs,
}) {
  const isAllActive = !activeCategory;
  const activeKey = toCategoryKey(activeCategory);

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Filter thoughts by category"
    >
      <button
        ref={(el) => {
          if (filterButtonRefs?.current) {
            filterButtonRefs.current.__ALL__ = el;
          }
        }}
        type="button"
        aria-pressed={isAllActive}
        onClick={() => onSelectCategory(null)}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
          isAllActive
            ? 'border-[#252720] bg-[#252720] font-semibold text-[#FCFBF8]'
            : 'border-[#E6E1D8] bg-[#FCFBF8] font-medium text-[#5F6258] hover:border-[#71816B] hover:text-[#252720]'
        }`}
      >
        {isAllActive && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
        <span>All ({totalCount})</span>
      </button>

      {categories.map((item) => {
        const isActive = !isAllActive && activeKey === toCategoryKey(item.category);
        return (
          <button
            key={item.category}
            ref={(el) => {
              if (filterButtonRefs?.current) {
                filterButtonRefs.current[item.category] = el;
              }
            }}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectCategory(item.category)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
              isActive
                ? 'border-[#252720] bg-[#252720] font-semibold text-[#FCFBF8]'
                : 'border-[#E6E1D8] bg-[#FCFBF8] font-medium text-[#5F6258] hover:border-[#71816B] hover:text-[#252720]'
            }`}
          >
            {isActive && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>
              {item.category} ({item.count})
            </span>
          </button>
        );
      })}
    </div>
  );
}
