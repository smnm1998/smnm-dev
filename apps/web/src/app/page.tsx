import { ThemeSwitcher } from "@/features/theme/theme-switcher";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-3xl font-bold">smnm</h1>
      <p className="mt-2 text-muted-foreground">블로그입니다.</p>
      <ThemeSwitcher />
    </main>
  );
}
