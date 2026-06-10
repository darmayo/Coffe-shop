import ProductCard from '@/Components/POS/ProductCard';

export default function ProductGrid({ products, onAdd }) {
    if (!products.length) {
        return (
            <div className="flex h-full min-h-[420px] items-center justify-center border border-dashed border-neutral-300 bg-white/60 text-xs font-semibold text-stone-500">
                Menu tidak ditemukan
            </div>
        );
    }

    return (
        <div className="grid max-w-[820px] grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4">
            {products.map((product) => (
                <ProductCard key={product.id} product={product} onAdd={onAdd} />
            ))}
        </div>
    );
}
