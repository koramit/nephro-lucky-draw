import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export default function ActionLink({
    icon: Icon,
    children,
    className,
    ...props
}: ComponentProps<typeof Link> & { icon: LucideIcon }) {
    return (
        <Link
            {...props}
            className={cn(
                'group/action inline-flex items-center gap-2',
                className,
            )}
        >
            <Icon
                aria-hidden="true"
                className="size-4 shrink-0 group-data-loading/action:hidden"
            />
            <Spinner className="hidden shrink-0 group-data-loading/action:inline-block" />
            {children}
        </Link>
    );
}
