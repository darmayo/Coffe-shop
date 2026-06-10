import { formatRupiah } from '@/data/products';

export default function ProductCard({ product, onAdd }) {
    const isAvailable = product.status === 'Available' && !product.isOutOfStock;

    return (
        <button
            type="button"
            onClick={() => onAdd(product)}
            disabled={!isAvailable}
            className="group relative flex h-[162px] flex-col rounded-xl border border-neutral-200 bg-white p-2.5 text-left shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#dfaa8e] disabled:cursor-not-allowed disabled:opacity-70 sm:h-[178px] sm:p-3"
        >
            <div className="h-[92px] overflow-hidden rounded-lg bg-[#eee9e3] sm:h-[108px]">
                <img
                    src={product.image}
                    alt={product.name}
                    width="220"
                    height="150"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
            </div>
            <div className="mt-2 min-h-0 flex-1">
                <h3 className="truncate text-[12px] font-medium leading-snug text-stone-800 sm:text-[13px]">
                    {product.name}
                </h3>
                <div className="mt-1 text-right">
                    <span className="text-[13px] font-semibold text-stone-950 sm:text-[15px]">
                        {formatRupiah(product.price)}
                    </span>
                </div>
            </div>
            {product.isLowStock ? (
                <span className="absolute left-3 top-3 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-black text-amber-800">
                    Low stock
                </span>
            ) : null}
            {!isAvailable ? (
                <span className="absolute right-3 top-3 rounded-full bg-stone-950 px-2 py-1 text-[10px] font-black text-white">
                    {product.isOutOfStock ? 'Out of stock' : product.status}
                </span>
            ) : null}
        </button>
    );
}
