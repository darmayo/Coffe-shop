import { categories } from '@/data/products';

export default function CategoryTabs({ activeCategory, onChange }) {
    return (
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-[#d9d9d9] p-1 sm:max-w-[420px]">
            {categories.map((category) => {
                const isActive = activeCategory === category;

                return (
                    <button
                        key={category}
                        type="button"
                        onClick={() => onChange(category)}
                        className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                            isActive
                                ? 'bg-stone-950 text-white shadow-sm'
                                : 'text-stone-600 hover:bg-white hover:text-stone-950'
                        }`}
                    >
                        {category}
                    </button>
                );
            })}
        </div>
    );
}
