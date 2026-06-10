import MenuFormModal from '@/Components/Menu/MenuFormModal';
import MenuManagementTable from '@/Components/Menu/MenuManagementTable';
import AppShell from '@/Components/POS/AppShell';
import AccessibleDialog from '@/Components/AccessibleDialog';
import { categories, menuStatuses } from '@/data/products';
import { Head } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

export default function MenuManagement({ menuItems: initialMenuItems = [] }) {
    const [modal, setModal] = useState({ open: false, title: 'Tambah Menu', product: null });
    const [stockModal, setStockModal] = useState({ open: false, mode: 'adjustment', product: null, confirm: false });
    const [menuItems, setMenuItems] = useState(initialMenuItems);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('All');
    const [status, setStatus] = useState('All');
    const [isSaving, setIsSaving] = useState(false);
    const [isStockSaving, setIsStockSaving] = useState(false);
    const [stockForm, setStockForm] = useState({ quantity: '', reason: '' });
    const [notice, setNotice] = useState(null);

    useEffect(() => {
        setMenuItems(initialMenuItems);
    }, [initialMenuItems]);

    const filteredMenus = useMemo(() => {
        const keyword = query.trim().toLowerCase();

        return menuItems.filter((item) => {
            const matchesQuery = item.name.toLowerCase().includes(keyword);
            const matchesCategory = category === 'All' || item.category === category;
            const matchesStatus = status === 'All' || item.status === status;

            return matchesQuery && matchesCategory && matchesStatus;
        });
    }, [menuItems, query, category, status]);

    async function saveMenu(form) {
        setIsSaving(true);

        try {
            const payload = new FormData();
            payload.append('name', form.name);
            payload.append('price', form.price);
            payload.append('category', form.category);
            payload.append('status', form.status);
            payload.append('track_stock', form.track_stock ? '1' : '0');
            if (form.stock_quantity !== '') {
                payload.append('stock_quantity', form.stock_quantity);
            }
            if (form.low_stock_threshold !== '') {
                payload.append('low_stock_threshold', form.low_stock_threshold);
            }

            if (form.imageFile) {
                payload.append('image_file', form.imageFile);
            }

            if (form.id) {
                payload.append('_method', 'PUT');
            }

            const response = form.id
                ? await window.axios.post(`/api/menu-items/${form.id}`, payload, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                })
                : await window.axios.post('/api/menu-items', payload, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });

            const savedMenu = response.data.data;

            setMenuItems((items) => {
                if (form.id) {
                    return items.map((item) => (item.id === savedMenu.id ? savedMenu : item));
                }

                return [savedMenu, ...items].sort((a, b) => a.name.localeCompare(b.name));
            });
            setModal({ open: false, title: 'Tambah Menu', product: null });
            setNotice({ type: 'success', message: 'Menu saved.' });
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Menu gagal disimpan.' });
        } finally {
            setIsSaving(false);
        }
    }

    async function deleteMenu(id) {
        if (!window.confirm('Delete this menu item?')) {
            return;
        }

        try {
            await window.axios.delete(`/api/menu-items/${id}`);
            setMenuItems((items) => items.filter((item) => item.id !== id));
            setNotice({ type: 'success', message: 'Menu deleted.' });
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Menu gagal dihapus.' });
        }
    }

    async function cycleStatus(id) {
        const menuItem = menuItems.find((item) => item.id === id);

        if (!menuItem) {
            return;
        }

        const currentIndex = menuStatuses.indexOf(menuItem.status);
        const nextStatus = menuStatuses[(currentIndex + 1) % menuStatuses.length];

        try {
            const response = await window.axios.put(`/api/menu-items/${id}`, {
                ...menuItem,
                status: nextStatus,
            });

            setMenuItems((items) =>
                items.map((item) => (item.id === id ? response.data.data : item)),
            );
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Status menu gagal diubah.' });
        }
    }

    function openStockAction(product, mode) {
        setStockModal({ open: true, mode, product, confirm: false });
        setStockForm({ quantity: '', reason: '' });
        setNotice(null);
    }

    async function saveStockAction(event) {
        event.preventDefault();

        if (!stockModal.product) {
            return;
        }

        if (!stockModal.confirm) {
            setStockModal((current) => ({ ...current, confirm: true }));
            return;
        }

        setIsStockSaving(true);

        try {
            const endpoint = stockModal.mode === 'restock'
                ? `/api/menu-items/${stockModal.product.id}/restock`
                : `/api/menu-items/${stockModal.product.id}/stock-adjust`;
            const response = await window.axios.post(endpoint, {
                quantity: Number(stockForm.quantity || 0),
                reason: stockForm.reason,
            });
            const savedMenu = response.data.data;

            setMenuItems((items) => items.map((item) => (item.id === savedMenu.id ? savedMenu : item)));
            setStockModal({ open: false, mode: 'adjustment', product: null, confirm: false });
            setStockForm({ quantity: '', reason: '' });
            setNotice({
                type: 'success',
                message: stockModal.mode === 'restock' ? 'Restock success.' : 'Stock adjusted.',
            });
        } catch (error) {
            const errors = error.response?.data?.errors;
            setNotice({
                type: 'error',
                message: errors?.quantity?.[0] ?? errors?.reason?.[0] ?? error.response?.data?.message ?? 'Stock gagal diperbarui.',
            });
        } finally {
            setIsStockSaving(false);
        }
    }

    return (
        <>
            <Head title="Menu" />
            <AppShell active="Menu">
                <div className="mx-auto w-full max-w-[1200px]">
                    <div className="mb-5 flex items-center justify-between gap-4">
                        <h1 className="text-2xl font-black text-stone-950 sm:text-3xl">Menu</h1>
                        <button
                            type="button"
                            aria-label="Tambah menu"
                            onClick={() => setModal({ open: true, title: 'Tambah Menu', product: null })}
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-3xl font-black shadow-sm sm:h-16 sm:w-16 sm:text-5xl"
                        >
                            +
                        </button>
                    </div>

                    {notice ? (
                        <div
                            className={`mb-4 rounded-lg px-4 py-3 text-sm font-semibold ${
                                notice.type === 'error'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-emerald-50 text-emerald-700'
                            }`}
                        >
                            {notice.message}
                        </div>
                    ) : null}

                    <div className="mb-4 grid gap-2 md:grid-cols-[minmax(0,1fr)_160px_160px]">
                        <input
                            type="search"
                            aria-label="Search menu"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search menu"
                            className="h-11 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                        />
                        <select
                            value={category}
                            onChange={(event) => setCategory(event.target.value)}
                            className="h-11 rounded-xl border border-neutral-300 bg-white text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                            aria-label="Filter category"
                        >
                            {categories.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                        <select
                            value={status}
                            onChange={(event) => setStatus(event.target.value)}
                            className="h-11 rounded-xl border border-neutral-300 bg-white text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                            aria-label="Filter status"
                        >
                            {['All', ...menuStatuses].map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </div>

                    <MenuManagementTable
                        products={filteredMenus}
                        onEdit={(product) => setModal({ open: true, title: 'Edit Menu', product })}
                        onDelete={deleteMenu}
                        onStatusChange={cycleStatus}
                        onStockAction={openStockAction}
                    />
                </div>
                <MenuFormModal
                    isOpen={modal.open}
                    title={modal.title}
                    product={modal.product}
                    onSubmit={saveMenu}
                    onClose={() => setModal({ open: false, title: 'Tambah Menu', product: null })}
                    isSaving={isSaving}
                />
                {stockModal.open ? (
                    <AccessibleDialog
                        as="form"
                        labelledBy="stock-action-title"
                        onClose={() => setStockModal({ open: false, mode: 'adjustment', product: null, confirm: false })}
                        onSubmit={saveStockAction}
                        className="w-full max-w-[420px] rounded-xl bg-white p-5 shadow-2xl outline-none"
                    >
                            <h2 id="stock-action-title" className="text-lg font-black text-stone-950">
                                {stockModal.mode === 'restock' ? 'Restock' : 'Adjust Stock'}
                            </h2>
                            <p className="mt-1 text-sm font-semibold text-stone-500">
                                {stockModal.product?.name} current stock: {stockModal.product?.stockQuantity ?? 0}
                            </p>
                            <label className="mt-5 block">
                                <span className="text-sm font-black text-stone-950">Quantity</span>
                                <input
                                    type="number"
                                    value={stockForm.quantity}
                                    min={stockModal.mode === 'restock' ? '1' : undefined}
                                    onChange={(event) => {
                                        setStockForm((form) => ({ ...form, quantity: event.target.value }));
                                        setStockModal((current) => ({ ...current, confirm: false }));
                                    }}
                                    className="mt-2 h-11 w-full rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                                    required
                                />
                            </label>
                            <label className="mt-4 block">
                                <span className="text-sm font-black text-stone-950">Reason</span>
                                <textarea
                                    value={stockForm.reason}
                                    onChange={(event) => {
                                        setStockForm((form) => ({ ...form, reason: event.target.value }));
                                        setStockModal((current) => ({ ...current, confirm: false }));
                                    }}
                                    className="mt-2 min-h-24 w-full rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                                    required
                                />
                            </label>
                            {stockModal.confirm ? (
                                <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                                    Submit again to confirm this stock change.
                                </p>
                            ) : null}
                            <div className="mt-5 grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setStockModal({ open: false, mode: 'adjustment', product: null, confirm: false })}
                                    className="h-11 rounded-xl border border-neutral-300 px-4 text-sm font-black text-stone-700 hover:bg-stone-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isStockSaving}
                                    className="h-11 rounded-xl bg-stone-950 px-4 text-sm font-black text-white disabled:bg-neutral-300"
                                >
                                    {isStockSaving ? 'Saving' : stockModal.confirm ? 'Confirm Save' : 'Save'}
                                </button>
                            </div>
                    </AccessibleDialog>
                ) : null}
            </AppShell>
        </>
    );
}
