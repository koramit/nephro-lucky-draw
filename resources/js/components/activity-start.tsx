import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { th } from 'date-fns/locale/th';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { thaiDate, thaiMonth } from '@/lib/activity-start';

type FieldProps<T> = {
    className: string;
    disabled: boolean;
    value: T;
    onChange: (value: T) => void;
};

export function StartDate({
    className,
    disabled,
    value,
    onChange,
}: FieldProps<Date | undefined>) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    id="start-date"
                    type="button"
                    variant="outline"
                    disabled={disabled}
                    className={
                        className +
                        ' w-full justify-start bg-transparent font-normal'
                    }
                >
                    <CalendarDays />
                    {value ? thaiDate.format(value) : 'เลือกวันที่'}
                </Button>
            </DialogTrigger>
            <DialogContent
                aria-describedby={undefined}
                className="w-fit gap-1 p-1"
            >
                <DialogTitle className="px-3 pt-3 text-base">
                    วันที่เริ่มกิจกรรม
                </DialogTitle>
                <Calendar
                    mode="single"
                    required
                    autoFocus
                    locale={th}
                    defaultMonth={value}
                    selected={value}
                    formatters={{
                        formatCaption: (month) => thaiMonth.format(month),
                    }}
                    labels={{
                        labelGrid: (month) => thaiMonth.format(month),
                        labelDayButton: (day) => thaiDate.format(day),
                        labelNav: () => 'เปลี่ยนเดือน',
                        labelPrevious: () => 'เดือนก่อนหน้า',
                        labelNext: () => 'เดือนถัดไป',
                    }}
                    onSelect={(day) => {
                        onChange(day);
                        setOpen(false);
                    }}
                />
            </DialogContent>
        </Dialog>
    );
}

export function TimeSelect({
    unit,
    className,
    disabled,
    value,
    onChange,
}: FieldProps<string> & { unit: 'ชั่วโมง' | 'นาที' }) {
    const count = unit === 'ชั่วโมง' ? 24 : 60;

    return (
        <Select disabled={disabled} value={value} onValueChange={onChange}>
            <SelectTrigger
                aria-label={unit}
                className={
                    className +
                    ' mt-0 min-w-0 flex-1 tabular-nums data-[size=default]:h-11'
                }
            >
                <SelectValue placeholder={unit} />
            </SelectTrigger>
            <SelectContent className="max-h-64 min-w-0">
                {Array.from({ length: count }, (_, index) => {
                    const option = String(index).padStart(2, '0');
                    return (
                        <SelectItem key={option} value={option}>
                            {option}
                        </SelectItem>
                    );
                })}
            </SelectContent>
        </Select>
    );
}
