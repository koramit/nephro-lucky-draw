import type { ComponentProps } from 'react';
import { DayPicker } from 'react-day-picker';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function Calendar({ className, classNames, ...props }: ComponentProps<typeof DayPicker>) {
    const navigation = cn(buttonVariants({ variant: 'outline', size: 'icon' }), 'size-8 fill-current');

    return (
        <DayPicker
            data-slot="calendar"
            className={cn('relative w-fit bg-background p-3', className)}
            classNames={{
                nav: 'absolute inset-x-3 top-3 flex justify-between',
                button_previous: navigation,
                button_next: navigation,
                month_caption: 'flex h-8 items-center justify-center text-sm font-medium',
                month_grid: 'mt-2',
                weekday: 'h-8 text-xs font-normal text-muted-foreground',
                day: 'p-0',
                day_button: cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'size-9 font-normal'),
                today: '[&>button]:bg-accent [&>button]:font-bold',
                selected: '[&>button]:bg-emerald-700! [&>button]:text-white!',
                ...classNames,
            }}
            {...props}
        />
    );
}

export { Calendar };
