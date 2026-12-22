import { Home } from 'lucide-react';
import ActionLink from '@/components/action-link';
import { Head } from '@inertiajs/react';
import { home } from '@/routes';

export default function Forbidden() {
    return (
        <main lang="th" className="mx-auto max-w-lg p-8">
            <Head title="ไม่มีสิทธิ์เข้าถึง" />
            <h1 className="text-2xl font-bold">403 · ไม่มีสิทธิ์เข้าถึง</h1>
            <p className="my-4">บัญชีนี้ไม่มีสิทธิ์เข้าถึงหน้าที่ขอ</p>
            <ActionLink icon={Home} className="underline" href={home()}>
                กลับหน้าแรก
            </ActionLink>
        </main>
    );
}
