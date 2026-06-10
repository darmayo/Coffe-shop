import { categories, menuStatuses } from '@/data/products';
import { useEffect, useState } from 'react';

export default function MenuFormModal({ isOpen, title, product, onClose, onSubmit, isSaving = false }) {
    const [form, setForm] = useState({
        name: '',
        price: '',
        category: 'Coffee',
        status: 'Available',
        track_stock: false,
        stock_quantity: '',
        low_stock_threshold: '',
    });
    const [imagePreview, setImagePreview] = useState('/images/products/americano.png');
    const [imageFile, setImageFile] = useState(null);

    useEffect(() => {
        if (isOpen) {
            setForm({
                name: product?.name ?? '',
                price: product?.price ?? '',
                category: product?.category ?? 'Coffee',
                status: product?.status ?? 'Available',
                track_stock: Boolean(product?.trackStock),
                stock_quantity: product?.stockQuantity ?? '',
                low_stock_threshold: product?.lowStockThreshold ?? '',
            });
            setImagePreview(product?.image ?? '/images/products/americano.png');
            setImageFile(null);
        }
    }, [isOpen, product]);

    if (!isOpen) {
        return null;
    }

    function updateField(field, value) {
        setForm((current) => ({ ...current, [field]: value }));
    }

    function handleSubmit(event) {
        event.preventDefault();
        onSubmit({
            ...product,
            ...form,
            price: Number(form.price || 0),
            stock_quantity: form.stock_quantity === '' ? '' : Number(form.stock_quantity),
            low_stock_threshold: form.low_stock_threshold === '' ? '' : Number(form.low_stock_threshold),
            imageFile,
        });
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 p-4">
            <form onSubmit={handleSubmit} className="max-h-[calc(100vh-32px)] w-full max-w-[650px] overflow-y-auto rounded-xl bg-white px-4 py-5 shadow-xl sm:px-8 sm:py-6">
                <div className="flex items-center justify-between gap-3">
                    <button type="button" onClick={onClose} aria-label="Tutup form menu" className="text-3xl leading-none">
                        ←
                    </button>
                    <h2 className="text-xl font-black sm:text-3xl">{title}</h2>
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="rounded-md bg-[#2f8edc] px-4 py-2 text-sm font-medium text-white sm:px-7 sm:py-3 sm:text-xl"
                    >
                        {isSaving ? 'SAVING' : 'SUBMIT'}
                    </button>
                </div>

                <div className="mx-auto mt-8 grid w-full max-w-[470px] grid-cols-1 items-center gap-3 sm:mt-14 sm:grid-cols-[130px_1fr] sm:gap-x-6 sm:gap-y-10">
                    <label htmlFor="menu-name" className="text-sm font-black sm:text-lg">Nama Menu</label>
                    <input
                        id="menu-name"
                        name="name"
                        value={form.name}
                        onChange={(event) => updateField('name', event.target.value)}
                        className="h-10 rounded-md border border-black shadow-md focus:border-[#2f8edc] focus:ring-[#2f8edc]"
                        required
                    />
                    <label htmlFor="menu-price" className="text-sm font-black sm:text-lg">Harga</label>
                    <input
                        id="menu-price"
                        name="price"
                        type="number"
                        min="0"
                        value={form.price}
                        onChange={(event) => updateField('price', event.target.value)}
                        className="h-10 rounded-md border border-black shadow-md focus:border-[#2f8edc] focus:ring-[#2f8edc]"
                        required
                    />
                    <label htmlFor="menu-category" className="text-sm font-black sm:text-lg">Category</label>
                    <select
                        id="menu-category"
                        name="category"
                        value={form.category}
                        onChange={(event) => updateField('category', event.target.value)}
                        className="h-10 rounded-md border border-black shadow-md focus:border-[#2f8edc] focus:ring-[#2f8edc]"
                    >
                        {categories.filter((category) => category !== 'All').map((category) => (
                            <option key={category} value={category}>{category}</option>
                        ))}
                    </select>
                    <label htmlFor="menu-status" className="text-sm font-black sm:text-lg">Status</label>
                    <select
                        id="menu-status"
                        name="status"
                        value={form.status}
                        onChange={(event) => updateField('status', event.target.value)}
                        className="h-10 rounded-md border border-black shadow-md focus:border-[#2f8edc] focus:ring-[#2f8edc]"
                    >
                        {menuStatuses.map((status) => (
                            <option key={status} value={status}>{status}</option>
                        ))}
                    </select>
                    <label htmlFor="menu-track-stock" className="text-sm font-black sm:text-lg">Track Stock</label>
                    <label className="flex h-10 items-center gap-2 rounded-md border border-black px-3 shadow-md">
                        <input
                            id="menu-track-stock"
                            type="checkbox"
                            checked={form.track_stock}
                            onChange={(event) => updateField('track_stock', event.target.checked)}
                        />
                        <span className="text-sm font-semibold">Enable stock</span>
                    </label>
                    <label htmlFor="menu-stock" className="text-sm font-black sm:text-lg">Stock</label>
                    <input
                        id="menu-stock"
                        type="number"
                        min="0"
                        value={form.stock_quantity}
                        onChange={(event) => updateField('stock_quantity', event.target.value)}
                        disabled={!form.track_stock}
                        className="h-10 rounded-md border border-black shadow-md focus:border-[#2f8edc] focus:ring-[#2f8edc] disabled:bg-neutral-100"
                    />
                    <label htmlFor="menu-low-stock" className="text-sm font-black sm:text-lg">Low Stock</label>
                    <input
                        id="menu-low-stock"
                        type="number"
                        min="0"
                        value={form.low_stock_threshold}
                        onChange={(event) => updateField('low_stock_threshold', event.target.value)}
                        disabled={!form.track_stock}
                        className="h-10 rounded-md border border-black shadow-md focus:border-[#2f8edc] focus:ring-[#2f8edc] disabled:bg-neutral-100"
                    />
                </div>

                <div className="mx-auto mt-8 flex h-[190px] w-[170px] flex-col items-center justify-center border-x border-neutral-200 bg-white shadow-md sm:mt-14 sm:h-[220px] sm:w-[190px]">
                    <div className="flex h-[154px] w-[154px] items-center justify-center overflow-hidden bg-[#d9d9d9] text-5xl text-stone-700">
                        <img
                            src={imagePreview}
                            alt=""
                            width="154"
                            height="154"
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                        />
                    </div>
                    <label className="mt-2 cursor-pointer rounded-md bg-[#eeeeee] px-7 py-2 text-[9px] shadow-md">
                        choose file
                        <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) {
                                    setImageFile(file);
                                    setImagePreview(URL.createObjectURL(file));
                                }
                            }}
                        />
                    </label>
                </div>
            </form>
        </div>
    );
}
