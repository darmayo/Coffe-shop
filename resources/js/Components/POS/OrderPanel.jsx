import OrderItem from '@/Components/POS/OrderItem';
import { formatRupiah } from '@/data/products';

export default function OrderPanel({
    items,
    totals,
    serviceType,
    tableNumber,
    customerName,
    orderNote,
    onServiceTypeChange,
    onTableNumberChange,
    onCustomerNameChange,
    onOrderNoteChange,
    onClear,
    onIncrease,
    onDecrease,
    onRemove,
    onUpdateNote,
    onCharge,
}) {
    const hasItems = items.length > 0;

    return (
        <aside className="flex h-full min-h-[420px] flex-col rounded-xl border border-neutral-200 bg-white shadow-sm">
            <div className="shrink-0 border-b border-neutral-200 px-4 py-4">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#f1f1f1] p-1">
                    {['Dine In', 'Take Away'].map((type) => (
                        <button
                            key={type}
                            type="button"
                            onClick={() => onServiceTypeChange(type)}
                            className={`h-9 rounded-lg text-xs font-black transition ${
                                serviceType === type
                                    ? 'bg-white text-stone-950 shadow-sm'
                                    : 'text-stone-500 hover:text-stone-900'
                            }`}
                        >
                            {type}
                        </button>
                    ))}
                </div>
                <div className="mt-3 grid gap-2">
                    <div className="grid grid-cols-2 gap-2">
                        <input
                            value={tableNumber}
                            onChange={(event) => onTableNumberChange(event.target.value)}
                            placeholder="Table"
                            className="h-9 rounded-lg border border-neutral-200 text-xs font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                        />
                        <input
                            value={customerName}
                            onChange={(event) => onCustomerNameChange(event.target.value)}
                            placeholder="Customer"
                            className="h-9 rounded-lg border border-neutral-200 text-xs font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                        />
                    </div>
                    <input
                        value={orderNote}
                        onChange={(event) => onOrderNoteChange(event.target.value)}
                        placeholder="Order note"
                        className="h-9 rounded-lg border border-neutral-200 text-xs font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                    />
                </div>
                <div className="sr-only">
                    {items.reduce((sum, item) => sum + item.quantity, 0)} item
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
                {hasItems ? (
                    <div className="space-y-4">
                        {items.map((item) => (
                            <OrderItem
                                key={item.id}
                                item={item}
                                onIncrease={onIncrease}
                                onDecrease={onDecrease}
                                onRemove={onRemove}
                                onUpdateNote={onUpdateNote}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex h-full items-center justify-center text-center">
                        <div>
                            <p className="text-sm font-black text-stone-900">No items selected</p>
                            <p className="mt-1 max-w-[220px] text-xs font-semibold text-stone-500">
                                Choose a menu item to start an order.
                            </p>
                        </div>
                    </div>
                )}
            </div>

            <div className="shrink-0 border-t border-neutral-200 p-4 sm:p-5">
                <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between text-stone-500">
                        <span>Subtotal</span>
                        <span className="font-semibold text-stone-800">{formatRupiah(totals.subtotal)}</span>
                    </div>
                    <div className="flex items-center justify-between text-stone-500">
                        <span>Discount</span>
                        <span className="font-semibold text-stone-800">-{formatRupiah(totals.discount)}</span>
                    </div>
                    <div className="flex items-center justify-between text-stone-500">
                        <span>Service</span>
                        <span className="font-semibold text-stone-800">{formatRupiah(totals.service)}</span>
                    </div>
                    <div className="flex items-center justify-between text-base font-black text-stone-950">
                        <span>Total</span>
                        <span>{formatRupiah(totals.total)}</span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onClear}
                    disabled={!hasItems}
                    className="mt-4 h-10 w-full border-y border-neutral-500 px-4 text-sm font-black text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    Clear Sale
                </button>

                <button
                    type="button"
                    disabled={!hasItems}
                    onClick={onCharge}
                    className="mt-3 h-14 w-full rounded-xl bg-[#128bf2] px-4 text-xl font-medium text-white shadow-sm transition hover:bg-[#0879d6] disabled:cursor-not-allowed disabled:bg-[#d9d9d9] disabled:text-black sm:h-[60px] sm:text-3xl"
                >
                    Charge {formatRupiah(totals.total)}
                </button>
            </div>
        </aside>
    );
}
