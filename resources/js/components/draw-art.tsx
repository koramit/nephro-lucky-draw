export default function DrawArt() {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 360 170"
            className="w-full bg-[#0a483c]"
        >
            <defs>
                <path
                    id="fir"
                    d="M0 0 -24 36H-13L-35 67H-21L-46 101Q0 112 46 101L21 67H35L13 36H24Z"
                />
                <path id="spark" d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9" />
                <g id="parcel">
                    <path
                        fill="none"
                        stroke="#ffda82"
                        strokeWidth="3"
                        d="M0 0C-26-18-6-22 0 0C6-22 26-18 0 0"
                    />
                    <rect x="-21" width="42" height="35" rx="3" />
                    <path
                        stroke="#690f24"
                        opacity=".25"
                        strokeWidth="4"
                        d="M-21 10H21"
                    />
                    <rect x="-24" width="48" height="9" rx="2" />
                    <path stroke="#ffda82" strokeWidth="7" d="M0 0V35" />
                </g>
            </defs>
            <circle cx="180" cy="99" r="92" fill="#105847" />
            <g fill="#387965">
                <use href="#fir" transform="translate(46 57) scale(.8)" />
                <use href="#fir" transform="translate(312 44) scale(.9)" />
            </g>
            <g fill="#21634f">
                <use href="#fir" transform="translate(84 37)" />
                <use href="#fir" transform="translate(278 61) scale(.8)" />
            </g>
            <path d="M0 115Q85 105 166 137T360 106V170H0" fill="#c3e6db" />
            <path d="M0 139Q90 158 191 133T360 135V170H0" fill="#f7fffc" />
            <ellipse cx="180" cy="151" rx="108" ry="8" fill="#d8eee6" />
            <use
                href="#fir"
                transform="translate(180 25) scale(1.24 1.12)"
                fill="#0b8861"
            />
            <path
                d="M151 64Q180 75 209 64M138 99Q180 112 222 99"
                fill="none"
                stroke="#07563e"
                strokeWidth="6"
            />
            <path
                d="M158 56Q184 62 197 48M146 87Q176 95 212 78M135 126Q186 127 224 110"
                fill="none"
                stroke="#ffe09c"
                strokeWidth="2.5"
            />
            <path
                fill="#ffcf60"
                d="M180 8L185 19 197 20 188 29 190 41 180 35 170 41 172 29 163 20 175 19Z"
            />
            <g fill="#ff4054" stroke="#ff9d85" strokeWidth="1.5">
                <circle cx="177" cy="58" r="5" />
                <circle cx="199" cy="83" r="6" />
                <circle cx="157" cy="90" r="5" />
                <circle cx="179" cy="123" r="6" />
            </g>
            <use
                href="#parcel"
                transform="translate(122 111) rotate(-6)"
                fill="#d21e3b"
            />
            <use
                href="#parcel"
                transform="translate(148 132) scale(.65)"
                fill="#ee5261"
            />
            <use
                href="#parcel"
                transform="translate(231 110) scale(1.1)"
                fill="#e22a40"
            />
            <use
                href="#parcel"
                transform="translate(208 132) scale(.7)"
                fill="#127050"
            />
            <g fill="#ffe19c">
                <use href="#spark" x="58" y="32" />
                <use href="#spark" x="126" y="68" />
                <use href="#spark" x="245" y="37" />
                <use href="#spark" x="313" y="89" />
            </g>
            {Array.from({ length: 48 }, (_, i) => (
                <circle
                    key={i}
                    cx={(i * 113) % 360}
                    cy={(i * 43) % 134}
                    r={i % 3 === 0 ? 2 : 1}
                    fill="white"
                    opacity=".8"
                />
            ))}
        </svg>
    );
}
