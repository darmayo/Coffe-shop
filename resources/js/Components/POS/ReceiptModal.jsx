import { formatRupiah } from '@/data/products';

export default function ReceiptModal({ receipt, onNewOrder, onClose }) {
    if (!receipt) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
            <section className="receipt-modal max-h-[calc(100vh-32px)] w-full max-w-[460px] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
                <div className="text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-stone-950 text-2xl font-black text-[#dfaa8a]">
                        PC
                    </div>
                    <h2 className="mt-3 text-xl font-black text-stone-950">POSH COFFEE</h2>
                    <p className="text-xs font-semibold text-stone-500">Main Store</p>
                </div>

                <div className="mt-5 rounded-xl border border-neutral-200 p-4 text-sm">
                    <div className="flex justify-between gap-3">
                        <span className="text-stone-500">Transaction</span>
                        <span className="font-black text-stone-950">{receipt.id}</span>
                    </div>
                    <div className="mt-2 flex justify-between gap-3">
                        <span className="text-stone-500">Date</span>
                        <span className="font-semibold text-stone-800">{receipt.date}</span>
                    </div>
                    <div className="mt-2 flex justify-between gap-3">
                        <span className="text-stone-500">Cashier</span>
                        <span className="font-semibold text-stone-800">{receipt.cashier}</span>
                    </div>
                    <div className="mt-2 flex justify-between gap-3">
                        <span className="text-stone-500">Service</span>
                        <span className="font-semibold text-stone-800">{receipt.serviceType}</span>
                    </div>
                    {receipt.tableNumber ? (
                        <div className="mt-2 flex justify-between gap-3">
                            <span className="text-stone-500">Table</span>
                            <span className="font-semibold text-stone-800">{receipt.tableNumber}</span>
                        </div>
                    ) : null}
                    {receipt.customerName ? (
                        <div className="mt-2 flex justify-between gap-3">
                            <span className="text-stone-500">Customer</span>
                            <span className="font-semibold text-stone-800">{receipt.customerName}</span>
                        </div>
                    ) : null}
                </div>

                <div className="mt-5 space-y-3">
                    {receipt.items.map((item) => (
                        <div key={item.id} className="flex items-start justify-between gap-3 text-sm">
                            <div className="min-w-0">
                                <p className="font-black text-stone-950">{item.name}</p>
                                <p className="text-xs font-semibold text-stone-500">
                                    {item.quantity} × {formatRupiah(item.price)}
                                    {item.note ? ` • ${item.note}` : ''}
                                </p>
                            </div>
                            <span className="shrink-0 font-black text-stone-950">
                                {formatRupiah(item.price * item.quantity)}
                            </span>
                        </div>
                    ))}
                </div>

                <div className="mt-5 border-t border-dashed border-neutral-300 pt-4 text-sm">
                    <div className="flex justify-between">
                        <span className="text-stone-500">Subtotal</span>
                        <span className="font-semibold">{formatRupiah(receipt.totals.subtotal)}</span>
                    </div>
                    <div className="mt-2 flex justify-between">
                        <span className="text-stone-500">Discount</span>
                        <span className="font-semibold">-{formatRupiah(receipt.totals.discount)}</span>
                    </div>
                    <div className="mt-2 flex justify-between">
                        <span className="text-stone-500">Service</span>
                        <span className="font-semibold">{formatRupiah(receipt.totals.service)}</span>
                    </div>
                    <div className="mt-2 flex justify-between">
                        <span className="text-stone-500">Tax</span>
                        <span className="font-semibold">{formatRupiah(receipt.totals.tax ?? 0)}</span>
                    </div>
                    <div className="mt-3 flex justify-between text-lg font-black text-stone-950">
                        <span>Total</span>
                        <span>{formatRupiah(receipt.totals.total)}</span>
                    </div>
                </div>

                <div className="mt-5 rounded-xl bg-[#f1f1f1] p-4 text-sm">
                    <div className="flex justify-between">
                        <span className="text-stone-500">Method</span>
                        <span className="font-black">{receipt.payment.method}</span>
                    </div>
                    <div className="mt-2 flex justify-between">
                        <span className="text-stone-500">Paid</span>
                        <span className="font-semibold">{formatRupiah(receipt.payment.paidAmount)}</span>
                    </div>
                    <div className="mt-2 flex justify-between">
                        <span className="text-stone-500">Change</span>
                        <span className="font-semibold">{formatRupiah(receipt.payment.change)}</span>
                    </div>
                </div>

                <p className="mt-5 text-center text-sm font-semibold text-stone-500">
                    Thank you for visiting Posh Coffee.
                </p>
                {receipt.orderNote ? (
                    <p className="mt-2 text-center text-xs font-semibold text-stone-500">
                        {receipt.orderNote}
                    </p>
                ) : null}

                <div className="mt-6 grid grid-cols-3 gap-2">
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="h-11 rounded-xl border border-neutral-300 text-xs font-black hover:bg-stone-50"
                    >
                        Print Receipt
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-11 rounded-xl border border-neutral-300 text-xs font-black hover:bg-stone-50"
                    >
                        Download
                    </button>
                    <button
                        type="button"
                        onClick={onNewOrder}
                        className="h-11 rounded-xl bg-[#128bf2] text-xs font-black text-white hover:bg-[#0879d6]"
                    >
                        New Order
                    </button>
                </div>

                <div className="thermal-receipt hidden">
                    <div className="center bold">POSH COFFEE</div>
                    <div className="center">Main Store</div>
                    <div className="line" />
                    <div>No: {receipt.id}</div>
                    <div>Date: {receipt.date}</div>
                    <div>Cashier: {receipt.cashier}</div>
                    <div>Service: {receipt.serviceType}</div>
                    {receipt.tableNumber ? <div>Table: {receipt.tableNumber}</div> : null}
                    {receipt.customerName ? <div>Customer: {receipt.customerName}</div> : null}
                    <div className="line" />
                    {receipt.items.map((item) => (
                        <div key={item.id} className="item-row">
                            <div>
                                <div>{item.name}</div>
                                <div>{item.quantity} x {formatRupiah(item.price)}</div>
                            </div>
                            <div>{formatRupiah(item.price * item.quantity)}</div>
                        </div>
                    ))}
                    <div className="line" />
                    <div className="item-row"><span>Subtotal</span><span>{formatRupiah(receipt.totals.subtotal)}</span></div>
                    <div className="item-row"><span>Discount</span><span>-{formatRupiah(receipt.totals.discount)}</span></div>
                    <div className="item-row"><span>Service</span><span>{formatRupiah(receipt.totals.service)}</span></div>
                    <div className="item-row"><span>Tax</span><span>{formatRupiah(receipt.totals.tax ?? 0)}</span></div>
                    <div className="item-row bold"><span>Total</span><span>{formatRupiah(receipt.totals.total)}</span></div>
                    <div className="line" />
                    <div className="item-row"><span>{receipt.payment.method}</span><span>{formatRupiah(receipt.payment.paidAmount)}</span></div>
                    <div className="item-row"><span>Change</span><span>{formatRupiah(receipt.payment.change)}</span></div>
                    <div className="line" />
                    <div className="center">Thank you</div>
                </div>
            </section>
        </div>
    );
}
