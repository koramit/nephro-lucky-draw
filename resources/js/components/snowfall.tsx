import { Snowflake } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

export default function Snowfall() {
    const [enabled, setEnabled] = useState(true);

    return (
        <>
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="rounded-full border border-white/30 motion-reduce:hidden"
                aria-label="หิมะตก"
                aria-pressed={enabled}
                title={enabled ? 'ปิดหิมะ' : 'เปิดหิมะ'}
                onClick={() => setEnabled(!enabled)}
            >
                <Snowflake
                    className={enabled ? 'text-amber-200' : 'opacity-50'}
                />
            </Button>
            {enabled && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none fixed inset-0 z-40 overflow-hidden text-white motion-reduce:hidden"
                >
                    {Array.from({ length: 64 }, (_, i) => (
                        <span
                            key={i}
                            className="absolute top-0 animate-[snowfall_linear_infinite] rounded-full drop-shadow-[0_1px_2px_#00513b40] even:max-sm:hidden"
                            style={{
                                left: ((i * 37) % 101) + '%',
                                animationDelay: -(i * 1.73) + 's',
                                animationDuration: 8 + ((i * 7) % 11) + 's',
                                opacity: 0.4 + (i % 5) * 0.1,
                            }}
                        >
                            {i % 5 === 0 ? (
                                <Snowflake size={12 + (i % 9)} />
                            ) : (
                                <span
                                    className="block rounded-full bg-white"
                                    style={{
                                        width: 3 + (i % 4),
                                        height: 3 + (i % 4),
                                    }}
                                />
                            )}
                        </span>
                    ))}
                </div>
            )}
        </>
    );
}
