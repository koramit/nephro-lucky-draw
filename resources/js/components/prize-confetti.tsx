import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';

const colors = ['#ff3755', '#ffcf48', '#54e6a7', '#fff5cf', '#ff884b'];

export default function PrizeConfetti() {
    return createPortal(
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-60 overflow-hidden motion-reduce:hidden"
        >
            {Array.from({ length: 100 }, (_, i) => {
                const left = i % 2 === 0;
                const distance = 8 + ((i * 37) % 68);
                return (
                    <span
                        key={i}
                        className="absolute top-2/3 h-3 w-2 animate-[prize-burst_linear_both] rounded-xs nth-[3n]:rounded-full"
                        style={
                            {
                                left: left ? '0%' : '100%',
                                backgroundColor: colors[i % colors.length],
                                '--travel':
                                    (left ? distance : -distance) + 'vw',
                                '--peak': -(36 + ((i * 17) % 49)) + 'vh',
                                animationDelay: ((i * 43) % 320) + 'ms',
                                animationDuration:
                                    1600 + ((i * 71) % 1050) + 'ms',
                            } as CSSProperties
                        }
                    />
                );
            })}
        </div>,
        document.body,
    );
}
