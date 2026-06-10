import OrderPanel from '@/Components/POS/OrderPanel';
import AppShell from '@/Components/POS/AppShell';
import PaymentModal from '@/Components/POS/PaymentModal';
import POSHeader from '@/Components/POS/POSHeader';
import ProductGrid from '@/Components/POS/ProductGrid';
import ReceiptModal from '@/Components/POS/ReceiptModal';
import { useEffect, useMemo, useState } from 'react';

export default function POSFrame() {
    const [activeCategory, setActiveCategory] = useState('All');
    const [query, setQuery] = useState('');
    const [menuItems, setMenuItems] = useState([]);
    const [orderItems, setOrderItems] = useState([]);
    const [serviceType, setServiceType] = useState('Dine In');
    const [tableNumber, setTableNumber] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [orderNote, setOrderNote] = useState('');
    const [isPaymentOpen, setIsPaymentOpen] = useState(false);
    const [isPaying, setIsPaying] = useState(false);
    const [isMenuLoading, setIsMenuLoading] = useState(true);
    const [isShiftLoading, setIsShiftLoading] = useState(true);
    const [currentShift, setCurrentShift] = useState(null);
    const [openingCash, setOpeningCash] = useState('');
    const [closingCash, setClosingCash] = useState('');
    const [shiftNote, setShiftNote] = useState('');
    const [notice, setNotice] = useState(null);
    const [receipt, setReceipt] = useState(null);

    useEffect(() => {
        loadMenu();
    }, []);

    useEffect(() => {
        loadCurrentShift();
    }, []);

    function loadCurrentShift() {
        setIsShiftLoading(true);
        window.axios
            .get('/api/shifts/current')
            .then((response) => setCurrentShift(response.data.data))
            .catch(() => setNotice({ type: 'error', message: 'Shift gagal dimuat.' }))
            .finally(() => setIsShiftLoading(false));
    }

    function loadMenu() {
        setIsMenuLoading(true);
        window.axios
            .get('/api/menu-items')
            .then((response) => setMenuItems(response.data.data))
            .catch(() => setNotice({ type: 'error', message: 'Menu gagal dimuat.' }))
            .finally(() => setIsMenuLoading(false));
    }

    const filteredProducts = useMemo(() => {
        const keyword = query.trim().toLowerCase();

        return menuItems.filter((product) => {
            const matchesCategory = activeCategory === 'All' || product.category === activeCategory;
            const matchesQuery = product.name.toLowerCase().includes(keyword);
            const isVisible = product.status !== 'Hidden';

            return isVisible && matchesCategory && matchesQuery;
        });
    }, [activeCategory, menuItems, query]);

    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discount = subtotal >= 100000 ? 5000 : 0;
    const service = Math.round(Math.max(subtotal - discount, 0) * 0.05);
    const total = Math.max(subtotal - discount + service, 0);
    const totals = { subtotal, discount, service, total };

    function addToOrder(product) {
        if (product.status !== 'Available') {
            return;
        }

        setOrderItems((items) => {
            const existing = items.find((item) => item.id === product.id);

            if (!existing) {
                return [...items, { ...product, quantity: 1, note: '' }];
            }

            return items.map((item) =>
                item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
            );
        });
    }

    function increaseQuantity(id) {
        setOrderItems((items) =>
            items.map((item) =>
                item.id === id ? { ...item, quantity: item.quantity + 1 } : item,
            ),
        );
    }

    function decreaseQuantity(id) {
        setOrderItems((items) =>
            items
                .map((item) =>
                    item.id === id ? { ...item, quantity: item.quantity - 1 } : item,
                )
                .filter((item) => item.quantity > 0),
        );
    }

    function removeItem(id) {
        setOrderItems((items) => items.filter((item) => item.id !== id));
    }

    function updateNote(id, note) {
        setOrderItems((items) =>
            items.map((item) => (item.id === id ? { ...item, note } : item)),
        );
    }

    function openPayment() {
        if (!orderItems.length) {
            return;
        }

        setIsPaymentOpen(true);
    }

    async function completePayment(payment) {
        if (!currentShift) {
            setNotice({ type: 'error', message: 'Open shift dulu sebelum checkout.' });
            return;
        }

        setIsPaying(true);

        try {
            const response = await window.axios.post('/api/orders', {
                items: orderItems.map((item) => ({
                    menu_item_id: item.id,
                    quantity: item.quantity,
                    note: item.note,
                })),
                payment_method: payment.method,
                paid_amount: payment.paidAmount,
                service_type: serviceType,
                table_number: tableNumber,
                customer_name: customerName,
                order_note: orderNote,
            });

            setReceipt(response.data.data);
            setIsPaymentOpen(false);
            loadCurrentShift();
            loadMenu();
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? error.response?.data?.errors?.shift?.[0] ?? 'Pembayaran gagal diproses.' });
        } finally {
            setIsPaying(false);
        }
    }

    async function openShift(event) {
        event.preventDefault();
        setIsShiftLoading(true);

        try {
            const response = await window.axios.post('/api/shifts/open', {
                opening_cash: Number(openingCash || 0),
                note: shiftNote,
            });
            setCurrentShift(response.data.data);
            setOpeningCash('');
            setShiftNote('');
            setNotice({ type: 'success', message: 'Shift opened.' });
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? error.response?.data?.errors?.shift?.[0] ?? 'Shift gagal dibuka.' });
        } finally {
            setIsShiftLoading(false);
        }
    }

    async function closeShift(event) {
        event.preventDefault();

        if (!currentShift) {
            return;
        }

        setIsShiftLoading(true);

        try {
            await window.axios.post(`/api/shifts/${currentShift.id}/close`, {
                closing_cash: Number(closingCash || 0),
                note: shiftNote,
            });
            setCurrentShift(null);
            setClosingCash('');
            setShiftNote('');
            setNotice({ type: 'success', message: 'Shift closed.' });
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Shift gagal ditutup.' });
        } finally {
            setIsShiftLoading(false);
        }
    }

    function startNewOrder() {
        setReceipt(null);
        setOrderItems([]);
        setServiceType('Dine In');
        setTableNumber('');
        setCustomerName('');
        setOrderNote('');
        setNotice(null);
        loadCurrentShift();
    }

    return (
        <AppShell active="Point of Sale" contentClassName="relative">
                <div className="mx-auto flex min-h-[calc(100vh-96px)] w-full max-w-[1440px] flex-col gap-4 md:min-h-[calc(100vh-48px)]">
                {notice ? (
                    <div
                        className={`rounded-lg px-4 py-3 text-sm font-semibold ${
                            notice.type === 'error'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-emerald-50 text-emerald-700'
                        }`}
                    >
                        {notice.message}
                    </div>
                ) : null}
                {currentShift ? (
                    <div className="rounded-xl border border-neutral-200 bg-white px-4 py-3 shadow-sm">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div className="grid gap-1 text-xs font-semibold text-stone-500 sm:grid-cols-4 lg:grid-cols-5 sm:gap-4">
                                <span>Shift #{currentShift.id}</span>
                                <span>Opening: {currentShift.openingCash.toLocaleString('id-ID')}</span>
                                <span>Cash sales: {currentShift.cashSales.toLocaleString('id-ID')}</span>
                                <span>Non-cash: {(currentShift.reconciliation?.nonCashSales ?? currentShift.nonCashTotal ?? 0).toLocaleString('id-ID')}</span>
                                <span>Expected: {currentShift.expectedCash.toLocaleString('id-ID')}</span>
                                <span>QRIS: {(currentShift.reconciliation?.qrisManual ?? 0).toLocaleString('id-ID')}</span>
                                <span>Debit: {(currentShift.reconciliation?.debitSales ?? 0).toLocaleString('id-ID')}</span>
                                <span>Credit: {(currentShift.reconciliation?.creditSales ?? 0).toLocaleString('id-ID')}</span>
                                <span>Refund/void/cancel: {(currentShift.reconciliation?.nonRevenueTotal ?? 0).toLocaleString('id-ID')}</span>
                            </div>
                            <form onSubmit={closeShift} className="grid gap-2 sm:grid-cols-[150px_minmax(0,1fr)_auto]">
                                <input
                                    type="number"
                                    min="0"
                                    value={closingCash}
                                    onChange={(event) => setClosingCash(event.target.value)}
                                    placeholder="Closing cash"
                                    className="h-10 rounded-lg border border-neutral-300 text-xs font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                                    required
                                />
                                <input
                                    value={shiftNote}
                                    onChange={(event) => setShiftNote(event.target.value)}
                                    placeholder="Shift note"
                                    className="h-10 rounded-lg border border-neutral-300 text-xs font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                                />
                                <button
                                    type="submit"
                                    disabled={isShiftLoading}
                                    className="h-10 rounded-lg bg-stone-950 px-4 text-xs font-black text-white disabled:bg-neutral-300"
                                >
                                    Close Shift
                                </button>
                            </form>
                        </div>
                    </div>
                ) : null}
                <header className="shrink-0 rounded-xl border border-neutral-200 bg-[#eeeeee] px-3 py-3 shadow-sm sm:px-4">
                    <POSHeader
                        activeCategory={activeCategory}
                        onCategoryChange={setActiveCategory}
                        query={query}
                        onQueryChange={setQuery}
                    />
                </header>

                <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
                    <section className="min-h-0 overflow-visible xl:overflow-y-auto xl:pr-1">
                        {isMenuLoading ? (
                            <div className="flex h-full min-h-[420px] items-center justify-center border border-dashed border-neutral-300 bg-white/60 text-xs font-semibold text-stone-500">
                                Loading menu...
                            </div>
                        ) : (
                            <ProductGrid products={filteredProducts} onAdd={addToOrder} />
                        )}
                    </section>

                    <section className="min-h-[420px] xl:min-h-0">
                        <OrderPanel
                            items={orderItems}
                            totals={totals}
                            serviceType={serviceType}
                            tableNumber={tableNumber}
                            customerName={customerName}
                            orderNote={orderNote}
                            onServiceTypeChange={setServiceType}
                            onTableNumberChange={setTableNumber}
                            onCustomerNameChange={setCustomerName}
                            onOrderNoteChange={setOrderNote}
                            onClear={() => setOrderItems([])}
                            onIncrease={increaseQuantity}
                            onDecrease={decreaseQuantity}
                            onRemove={removeItem}
                            onUpdateNote={updateNote}
                            onCharge={openPayment}
                        />
                    </section>
                </div>

                <PaymentModal
                    isOpen={isPaymentOpen}
                    totals={totals}
                    serviceType={serviceType}
                    items={orderItems}
                    onClose={() => setIsPaymentOpen(false)}
                    onConfirm={completePayment}
                    isSubmitting={isPaying}
                />

                <ReceiptModal
                    receipt={receipt}
                    onClose={() => setReceipt(null)}
                    onNewOrder={startNewOrder}
                />

                {!isShiftLoading && !currentShift ? (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                        <form onSubmit={openShift} className="w-full max-w-[420px] rounded-xl bg-white p-5 shadow-2xl">
                            <h2 className="text-xl font-black text-stone-950">Open Shift</h2>
                            <p className="mt-1 text-sm font-semibold text-stone-500">
                                Cashier shift must be opened before checkout.
                            </p>
                            <label className="mt-5 block">
                                <span className="text-sm font-black text-stone-950">Opening cash</span>
                                <input
                                    type="number"
                                    min="0"
                                    value={openingCash}
                                    onChange={(event) => setOpeningCash(event.target.value)}
                                    className="mt-2 h-11 w-full rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                                    required
                                />
                            </label>
                            <label className="mt-4 block">
                                <span className="text-sm font-black text-stone-950">Note</span>
                                <input
                                    value={shiftNote}
                                    onChange={(event) => setShiftNote(event.target.value)}
                                    className="mt-2 h-11 w-full rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                                />
                            </label>
                            <button
                                type="submit"
                                disabled={isShiftLoading}
                                className="mt-5 h-12 w-full rounded-xl bg-[#128bf2] text-sm font-black text-white disabled:bg-neutral-300"
                            >
                                {isShiftLoading ? 'Opening' : 'Open Shift'}
                            </button>
                        </form>
                    </div>
                ) : null}
            </div>
        </AppShell>
    );
}
