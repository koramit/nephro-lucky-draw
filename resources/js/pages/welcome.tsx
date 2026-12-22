import { ArrowLeft } from 'lucide-react';
import ActionLink from '@/components/action-link';
import { Head } from '@inertiajs/react';
import { useState } from 'react';
import DrawBoard from '@/components/draw-board';
import Snowfall from '@/components/snowfall';
import { demoActivity } from '@/lib/draw';
import { home } from '@/routes';

export default function Welcome() {
    const [activity, setActivity] = useState(() => demoActivity(Date.now()));
    return (
        <div lang="th" className="min-h-screen bg-[#073c32] p-4 text-white">
            <Head title={activity.name} />
            <Snowfall />
            <ActionLink icon={ArrowLeft} href={home()}>
                กลับหน้ากิจกรรม
            </ActionLink>
            <DrawBoard
                activity={activity}
                employeeId=""
                onDraw={(result) =>
                    setActivity({
                        ...activity,
                        results: [...activity.results, result],
                    })
                }
            />
        </div>
    );
}
