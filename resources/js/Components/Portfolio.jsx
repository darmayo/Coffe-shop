const screens = [
    { title: 'Point of Sale', image: '/images/pos-screen.png' },
    { title: 'Menu Management', image: '/images/menu-screen.png' },
    { title: 'Tambah Menu', image: '/images/form-screen.png' },
];

export default function Portfolio() {
    return (
        <section id="portfolio" className="bg-[#d9d9d9] px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#9b6048]">
                    Portfolio
                </p>
                <h2 className="mt-3 text-3xl font-black text-stone-950 sm:text-4xl">
                    Export Figma yang dipakai sebagai referensi visual.
                </h2>
                <div className="mt-8 grid gap-6 lg:grid-cols-3">
                    {screens.map((screen) => (
                        <article key={screen.title} className="bg-white p-3 shadow-sm">
                            <img
                                src={screen.image}
                                alt={screen.title}
                                className="aspect-[4/3] w-full object-cover"
                            />
                            <h3 className="mt-4 px-1 pb-2 text-lg font-black text-stone-950">
                                {screen.title}
                            </h3>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
