export default function About() {
    return (
        <section id="about" className="bg-[#f7efe9] px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:items-center">
                <div>
                    <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#9b6048]">
                        About
                    </p>
                    <h2 className="mt-3 text-3xl font-black text-stone-950 sm:text-4xl">
                        Layout dibuat dekat dengan desain kasir Posh Coffee.
                    </h2>
                    <p className="mt-5 leading-7 text-stone-700">
                        Komposisi memakai background abu-abu, kartu produk sederhana,
                        panel transaksi putih, dan aksen peach pada navigasi. Struktur
                        React dibuat modular supaya mudah dipindahkan menjadi fitur POS
                        atau dashboard admin penuh.
                    </p>
                </div>
                <img
                    src="/images/pos-screen.png"
                    alt="Tampilan point of sale Posh Coffee"
                    className="w-full border border-stone-200 bg-white shadow-lg"
                />
            </div>
        </section>
    );
}
