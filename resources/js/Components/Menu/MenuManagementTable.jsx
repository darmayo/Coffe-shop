import { formatRupiah } from '@/data/products';

function StatusBadge({ status }) {
    const styles = {
        Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        'Sold Out': 'bg-red-50 text-red-700 border-red-200',
        Hidden: 'bg-stone-100 text-stone-600 border-stone-200',
    };

    return (
        <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-black ${styles[status]}`}>
            {status}
        </span>
    );
}

function StockBadge({ product }) {
    if (!product.trackStock) {
        return null;
    }

    if (product.isOutOfStock) {
        return <span className="rounded-full bg-red-50 px-2 py-1 text-[10px] font-black text-red-700">Out</span>;
    }

    if (product.isLowStock) {
        return <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-black text-amber-700">Low</span>;
    }

    return <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-black text-emerald-700">{product.stockQuantity}</span>;
}

function LastMovement({ movement }) {
    if (!movement) {
        return <span className="text-[11px] font-semibold text-stone-400">Belum ada movement</span>;
    }

    const sign = movement.quantityChange > 0 ? '+' : '';

    return (
        <span className="text-[11px] font-semibold text-stone-500">
            {movement.type} {sign}{movement.quantityChange} ({movement.stockBefore ?? '-'} to {movement.stockAfter ?? '-'})
        </span>
    );
}

export default function MenuManagementTable({ products, onEdit, onDelete, onStatusChange, onStockAction }) {
    return (
        <div className="bg-white shadow-sm">
            <div className="hidden overflow-hidden rounded-xl md:block">
                <div className="grid grid-cols-[1fr_110px_110px_150px_120px_190px] border-b border-neutral-300 px-5 py-3 text-sm font-black text-stone-950">
                    <span>Nama Menu</span>
                    <span>Kategori</span>
                    <span className="text-right">Harga</span>
                    <span className="text-center">Stock</span>
                    <span className="text-center">Status</span>
                    <span className="text-right">Action</span>
                </div>
                <div className="max-h-[calc(100vh-210px)] overflow-y-auto">
                    {products.map((product) => (
                        <div
                            key={product.id}
                            className="grid w-full grid-cols-[1fr_110px_110px_150px_120px_190px] items-center border-b border-neutral-200 px-5 py-3 text-left text-sm transition hover:bg-[#f7efe9]"
                        >
                            <span className="flex items-center gap-3 font-semibold text-stone-900">
                                <img
                                    src={product.image}
                                    alt={product.name}
                                    width="48"
                                    height="48"
                                    loading="lazy"
                                    decoding="async"
                                    className="h-12 w-12 rounded-lg object-cover"
                                />
                                {product.name}
                            </span>
                            <span className="text-stone-600">{product.category}</span>
                            <span className="text-right font-black text-stone-950">
                                {formatRupiah(product.price)}
                            </span>
                            <span className="text-center">
                                <span className="flex flex-col items-center gap-1">
                                    <StockBadge product={product} />
                                    {product.trackStock ? <LastMovement movement={product.latestStockMovement} /> : null}
                                </span>
                            </span>
                            <span className="text-center">
                                <button type="button" onClick={() => onStatusChange(product.id)} aria-label={`Change ${product.name} status`}>
                                    <StatusBadge status={product.status} />
                                </button>
                            </span>
                            <span className="flex flex-wrap justify-end gap-2">
                                {product.trackStock ? (
                                    <>
                                        <button type="button" onClick={() => onStockAction(product, 'adjustment')} className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-black hover:bg-white">
                                            Adjust
                                        </button>
                                        <button type="button" onClick={() => onStockAction(product, 'restock')} className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-black text-emerald-700 hover:bg-emerald-50">
                                            Restock
                                        </button>
                                    </>
                                ) : null}
                                <button type="button" onClick={() => onEdit(product)} className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-black hover:bg-white">
                                    Edit
                                </button>
                                <button type="button" onClick={() => onDelete(product.id)} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-black text-red-600 hover:bg-red-50">
                                    Delete
                                </button>
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="grid gap-3 rounded-xl bg-[#e5e5e5] md:hidden">
                {products.map((product) => (
                    <div
                        key={product.id}
                        className="flex w-full items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3 text-left shadow-sm"
                    >
                        <img
                            src={product.image}
                            alt={product.name}
                            width="64"
                            height="64"
                            loading="lazy"
                            decoding="async"
                            className="h-16 w-16 shrink-0 rounded-lg object-cover"
                        />
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-black text-stone-950">
                                {product.name}
                            </span>
                            <span className="mt-1 block text-xs font-semibold text-stone-500">
                                {product.category}
                            </span>
                        </span>
                        <span className="shrink-0 text-right">
                            <span className="block text-sm font-black text-stone-950">
                                {formatRupiah(product.price)}
                            </span>
                            <span className="mt-1 block">
                                <StatusBadge status={product.status} />
                            </span>
                            {product.trackStock ? (
                                <span className="mt-2 flex justify-end gap-2">
                                    <button type="button" onClick={() => onStockAction(product, 'adjustment')} className="rounded-lg border border-neutral-200 px-2 py-1 text-[11px] font-black">
                                        Adjust
                                    </button>
                                    <button type="button" onClick={() => onStockAction(product, 'restock')} className="rounded-lg border border-emerald-200 px-2 py-1 text-[11px] font-black text-emerald-700">
                                        Restock
                                    </button>
                                </span>
                            ) : null}
                            <button type="button" onClick={() => onEdit(product)} className="mt-2 rounded-lg border border-neutral-200 px-2 py-1 text-[11px] font-black">
                                Edit
                            </button>
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}
