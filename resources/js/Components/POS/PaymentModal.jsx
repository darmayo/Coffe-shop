import PaymentMethodButton from '@/Components/POS/PaymentMethodButton';
import { formatRupiah } from '@/data/products';
import { useEffect, useMemo, useState } from 'react';

const methods = ['Cash', 'QRIS', 'Debit', 'Credit'];

export default function PaymentModal({ isOpen, totals, serviceType, items, onClose, onConfirm, isSubmitting = false }) {
    const [method, setMethod] = useState('Cash');
    const [paidAmount, setPaidAmount] = useState('');

    useEffect(() => {
        if (isOpen) {
            setMethod('Cash');
            setPaidAmount('');
        }
    }, [isOpen]);

    const paid = Math.trunc(Number(paidAmount || 0));
    const change = useMemo(() => Math.max(paid - totals.total, 0), [paid, totals.total]);
    const cashIsValid = method !== 'Cash' || paid >= totals.total;

    if (!isOpen) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
            <section className="w-full max-w-[520px] rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-stone-950">Payment</h2>
                        <p className="mt-1 text-sm font-semibold text-stone-500">
                            {items.length} menu selected • {serviceType}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-2xl font-black leading-none text-stone-400 hover:text-stone-950"
                        aria-label="Close payment"
                    >
                        ×
                    </button>
                </div>

                <div className="mt-5 rounded-2xl bg-[#f1f1f1] p-5">
                    <div className="flex items-center justify-between text-sm font-semibold text-stone-600">
                        <span>Subtotal</span>
                        <span>{formatRupiah(totals.subtotal)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-sm font-semibold text-stone-600">
                        <span>Discount</span>
                        <span>-{formatRupiah(totals.discount)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-sm font-semibold text-stone-600">
                        <span>Service</span>
                        <span>{formatRupiah(totals.service)}</span>
                    </div>
                    <div className="mt-4 border-t border-neutral-300 pt-4">
                        <p className="text-xs font-bold uppercase text-[#8b5b47]">Total Payment</p>
                        <p className="mt-1 text-3xl font-black text-stone-950 sm:text-4xl">
                            {formatRupiah(totals.total)}
                        </p>
                    </div>
                </div>

                <div className="mt-5">
                    <p className="text-sm font-black text-stone-950">Payment Method</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {methods.map((item) => (
                            <PaymentMethodButton
                                key={item}
                                method={item}
                                active={method === item}
                                onClick={setMethod}
                            />
                        ))}
                    </div>
                </div>

                {method === 'Cash' ? (
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        <label className="block">
                            <span className="text-sm font-black text-stone-950">Paid Amount</span>
                            <input
                                type="number"
                                min="0"
                                inputMode="numeric"
                                value={paidAmount}
                                onChange={(event) => setPaidAmount(event.target.value)}
                                className="mt-2 h-11 w-full rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#128bf2] focus:ring-[#128bf2]"
                                placeholder="0"
                            />
                        </label>
                        <div className="rounded-xl border border-neutral-200 bg-[#fff7f1] p-4">
                            <p className="text-xs font-bold uppercase text-[#8b5b47]">Change</p>
                            <p className="mt-1 text-xl font-black text-stone-950">{formatRupiah(change)}</p>
                        </div>
                    </div>
                ) : null}

                {!cashIsValid ? (
                    <p className="mt-3 text-sm font-semibold text-red-600">
                        Paid amount must be equal to or greater than total payment.
                    </p>
                ) : null}

                <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="h-12 rounded-xl border border-neutral-300 text-sm font-black text-stone-700 hover:bg-stone-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={!cashIsValid || isSubmitting}
                        onClick={() =>
                            onConfirm({
                                method,
                                paidAmount: method === 'Cash' ? paid : totals.total,
                                change: method === 'Cash' ? change : 0,
                            })
                        }
                        className="h-12 rounded-xl bg-[#128bf2] text-sm font-black text-white hover:bg-[#0879d6] disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-stone-500"
                    >
                        {isSubmitting ? 'Processing' : 'Confirm Payment'}
                    </button>
                </div>
            </section>
        </div>
    );
}
