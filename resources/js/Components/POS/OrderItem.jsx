import { formatRupiah } from '@/data/products';

export default function OrderItem({ item, onIncrease, onDecrease, onRemove, onUpdateNote }) {
    return (
        <article className="bg-white">
            <div className="flex gap-3">
                <img
                    src={item.image}
                    alt={item.name}
                    width="48"
                    height="48"
                    loading="lazy"
                    decoding="async"
                    className="h-12 w-12 object-cover"
                />
                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <h3 className="truncate text-base font-black text-stone-900">{item.name}</h3>
                        <div className="shrink-0 text-right">
                            <span className="block text-sm font-normal text-stone-900">
                                {formatRupiah(item.price * item.quantity)}
                            </span>
                            <button
                                type="button"
                                onClick={() => onRemove(item.id)}
                                className="mt-1 text-[11px] font-black text-red-500 hover:text-red-700"
                            >
                                Remove
                            </button>
                        </div>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-stone-500">
                        {formatRupiah(item.price)}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => onDecrease(item.id)}
                            className="flex h-6 w-6 items-center justify-center rounded-full border border-stone-200 text-sm font-black text-red-500 shadow-sm transition hover:bg-red-50"
                            aria-label={`Kurangi ${item.name}`}
                        >
                            −
                        </button>
                        <span className="min-w-5 text-center text-sm font-black text-stone-950">
                            {item.quantity}
                        </span>
                        <button
                            type="button"
                            onClick={() => onIncrease(item.id)}
                            className="flex h-6 w-6 items-center justify-center rounded-full border border-stone-200 text-sm font-black text-[#128bf2] shadow-sm transition hover:bg-blue-50"
                            aria-label={`Tambah ${item.name}`}
                        >
                            +
                        </button>
                    </div>
                    <input
                        type="text"
                        value={item.note}
                        onChange={(event) => onUpdateNote(item.id, event.target.value)}
                        aria-label={`Note for ${item.name}`}
                        placeholder="Add note, e.g. less sugar"
                        className="mt-2 h-8 w-full rounded-lg border border-neutral-200 px-2 text-xs font-semibold text-stone-700 placeholder:text-stone-400 focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                    />
                </div>
            </div>
        </article>
    );
}
