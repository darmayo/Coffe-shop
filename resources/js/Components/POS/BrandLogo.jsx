import { useState } from 'react';

export default function BrandLogo({ compact = false }) {
    const [imageFailed, setImageFailed] = useState(false);

    return (
        <div className="flex w-full items-center justify-center">
            <div className="flex w-full max-w-[122px] flex-col items-center justify-center rounded-xl border border-[#c89273] bg-stone-950 px-3 py-3 shadow-sm">
                <div className="text-center leading-none text-[#e0aa8a]">
                    <div className="text-4xl font-black tracking-normal">PC</div>
                    <div className="mt-2 text-[11px] font-black uppercase tracking-normal">
                        Posh Coffee
                    </div>
                </div>

                <img
                    src="/images/posh-coffee-logo.png"
                    alt=""
                    width="110"
                    height="46"
                    decoding="async"
                    className="sr-only"
                    onError={() => setImageFailed(true)}
                />

                {compact ? null : (
                    <div className="mt-3 rounded-full border border-[#c89273] bg-[#2a211d] px-3 py-1 text-center text-[10px] font-bold uppercase tracking-normal text-[#f0c1a8]">
                        {imageFailed ? 'Cashier Mode' : 'Cashier Mode'}
                    </div>
                )}
            </div>
        </div>
    );
}
