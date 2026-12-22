export default function DrawBrand() {
    return (
        <div className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <span className="shrink-0 rounded-xl bg-[#ce1936] p-2">
                <svg
                    aria-hidden="true"
                    viewBox="0 0 32 32"
                    className="size-6 fill-current"
                >
                    <path d="M10 4C5 4 2 10 2 16c0 5 2 9 6 9 3 0 5-3 4-6-.5-2-3-3-3-5 0-2 4-2 5-5 1-3-1-5-4-5Z" />
                    <path d="M22 4c5 0 8 6 8 12 0 5-2 9-6 9-3 0-5-3-4-6 .5-2 3-3 3-5 0-2-4-2-5-5-1-3 1-5 4-5Z" />
                    <path
                        d="M10 14q4 0 4 6v8m8-14q-4 0-4 6v8"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                    />
                </svg>
            </span>
            จับฉลากสาขาวักกะวิทยา
        </div>
    );
}
