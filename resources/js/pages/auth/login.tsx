import DrawBrand from '@/components/draw-brand';
import ActionLink from '@/components/action-link';
import { Form, Head, usePage } from '@inertiajs/react';
import { LogIn, Ticket } from 'lucide-react';
import DrawArt from '@/components/draw-art';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import Snowfall from '@/components/snowfall';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { home } from '@/routes';
import { store } from '@/routes/login';

const field =
    'h-11 border-stone-300 shadow-none focus-visible:border-emerald-600 focus-visible:ring-emerald-100 dark:border-stone-600';

export default function Login({ forgotPasswordUrl }: { forgotPasswordUrl: string | null }) {
    const { demoEnabled } = usePage().props;

    return (
        <main
            lang="th"
            className="grid min-h-dvh place-items-center winter-background bg-[radial-gradient(ellipse_at_top,#14634e,transparent_75%)] px-4 py-8 text-white dark:scheme-dark"
        >
            <Head title="เข้าร่วมกิจกรรม" />
            <div className="w-full max-w-sm">
                <div className="mb-4 flex items-center justify-between">
                    <DrawBrand />
                    <Snowfall />
                </div>
                <section className="overflow-hidden rounded-2xl border border-amber-200/40 bg-[#fffdf8] text-emerald-950 shadow-xl dark:bg-[#092f28] dark:text-emerald-50">
                    <DrawArt />
                    <div className="border-t-4 border-[#edc570] p-6 sm:p-8">
                        <h1 className="text-center text-2xl font-bold">
                            ลงชื่อเข้าร่วมกิจกรรม
                        </h1>
                        <Form
                            noValidate
                            {...store.form()}
                            resetOnError={['password']}
                            className="mt-6 grid gap-5"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="grid gap-2">
                                        <Label htmlFor="login">ชื่อบัญชี</Label>
                                        <Input
                                            id="login"
                                            name="login"
                                            autoComplete="username"
                                            autoCapitalize="none"
                                            spellCheck={false}
                                            className={field}
                                        />
                                        <InputError
                                            message={errors.login}
                                            role="alert"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="password">รหัสผ่าน</Label>
                                        <PasswordInput
                                            id="password"
                                            name="password"
                                            autoComplete="current-password"
                                            className={field}
                                        />
                                        <InputError
                                            message={errors.password}
                                            role="alert"
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        disabled={processing}
                                        className="h-11 bg-[#c81835] text-base font-bold text-white hover:bg-[#aa102b]"
                                    >
                                        {processing ? <Spinner /> : <LogIn />}
                                        {processing
                                            ? 'กำลังตรวจสอบบัญชี…'
                                            : 'เข้าร่วมกิจกรรม'}
                                    </Button>
                                </>
                            )}
                        </Form>
                        {forgotPasswordUrl && (
                            <div className="mt-4 text-right">
                                <a
                                    href={forgotPasswordUrl}
                                    className="text-xs font-medium underline underline-offset-4"
                                >
                                    ลืมรหัสผ่าน ?
                                </a>
                            </div>
                        )}
                    </div>
                </section>
                {demoEnabled && (
                    <ActionLink
                        icon={Ticket}
                        href={home({ query: { demo: 1 } })}
                        className="mt-5 flex items-center justify-center gap-2 text-sm font-semibold text-amber-200 hover:underline"
                    >
                        ลองจับฉลากแบบเดโม
                    </ActionLink>
                )}
            </div>
        </main>
    );
}
