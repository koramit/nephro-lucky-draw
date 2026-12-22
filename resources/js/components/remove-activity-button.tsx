import { router } from '@inertiajs/react';
import { Ban, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { destroy } from '@/routes/activities';

type Props = {
    activityId: string;
    hasDraws: boolean;
    disabled?: boolean;
    className?: string;
    onProcessingChange?: (processing: boolean) => void;
};

export default function RemoveActivityButton({
    activityId,
    hasDraws,
    disabled,
    className,
    onProcessingChange,
}: Props) {
    const [processing, setProcessing] = useState(false);
    const label = hasDraws ? 'ยกเลิกกิจกรรม' : 'ลบกิจกรรม';
    const Icon = hasDraws ? Ban : Trash2;
    function setPending(value: boolean) {
        setProcessing(value);
        onProcessingChange?.(value);
    }

    return (
        <Button
            type="button"
            variant="ghost"
            className={className}
            disabled={processing || disabled}
            aria-busy={processing}
            onClick={() => {
                if (window.confirm(label + '?')) {
                    router.delete(destroy.url(activityId), {
                        onStart: () => setPending(true),
                        onFinish: () => setPending(false),
                    });
                }
            }}
        >
            {processing ? <Spinner /> : <Icon />} {label}
        </Button>
    );
}
