const menuItems = [
    { name: 'Americano', price: 'Rp 18.000' },
    { name: 'Bolognese', price: 'Rp 27.000' },
    { name: 'Chicken Karage', price: 'Rp 27.000' },
    { name: 'Chocolate', price: 'Rp 25.000' },
    { name: 'Espresso', price: 'Rp 15.000' },
    { name: 'French Fries', price: 'Rp 20.000' },
];

export default function Hero() {
    return (
        <section id="home" className="bg-[#d9d9d9] px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.15fr_0.85fr]">
                <div className="space-y-7">
                    <div className="max-w-2xl">
                        <p className="text-sm font-bold uppercase tracking-[0.28em] text-[#9b6048]">
                            Coffee POS Interface
                        </p>
                        <h1 className="mt-4 text-4xl font-black leading-tight text-stone-950 sm:text-5xl lg:text-6xl">
                            Posh Coffee menu dibuat responsive dengan Laravel dan React.
                        </h1>
                        <p className="mt-5 text-base leading-7 text-stone-700 sm:text-lg">
                            Tampilan mengikuti export Figma: kartu menu putih, latar abu-abu,
                            panel order, tombol charge biru, dan navigasi bernuansa peach.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                        {menuItems.map((item) => (
                            <article key={item.name} className="bg-white p-3 shadow-sm">
                                <div className="aspect-square bg-stone-200">
                                    <img
                                        src="/images/menu-screen.png"
                                        alt=""
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                                <h3 className="mt-2 text-sm font-medium text-stone-800 underline">
                                    {item.name}
                                </h3>
                                <p className="mt-3 text-right text-sm font-black text-stone-950">
                                    {item.price}
                                </p>
                            </article>
                        ))}
                    </div>
                </div>

                <aside className="flex min-h-[520px] flex-col bg-white shadow-sm">
                    <div className="border-b border-stone-950 px-6 py-5 text-center font-black">
                        Dine IN <span className="text-sm">∨</span>
                    </div>
                    <div className="flex flex-1 flex-col px-6 py-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <span className="h-1 w-5 rounded-full bg-red-500" />
                                <span className="font-black">Americano</span>
                            </div>
                            <span className="text-sm">RP 18.000</span>
                        </div>
                        <div className="mt-auto space-y-4">
                            <div className="flex items-center justify-between border-t border-stone-500 pt-5 text-sm">
                                <span className="font-black">Total</span>
                                <span>RP 18.000</span>
                            </div>
                            <button className="w-full border-y border-stone-500 py-3 text-sm font-black">
                                Clear Sale
                            </button>
                            <button className="w-full rounded-xl bg-[#128bf2] px-5 py-5 text-2xl font-medium text-white shadow-sm sm:text-3xl">
                                Charge Rp 18.000
                            </button>
                        </div>
                    </div>
                </aside>
            </div>
        </section>
    );
}
