import { ButtonLink } from "@/components/ui/Button";
import { LogoMark } from "@/components/ui/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-5">
      <div className="flex max-w-md flex-col items-center text-center">
        <LogoMark className="size-16" />
        <h1 className="mt-6 text-4xl font-black text-ink">This tile is empty</h1>
        <p className="mt-3 text-lg text-ink-soft">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/">Back to home</ButtonLink>
          <ButtonLink href="/play/demo" variant="secondary">
            Play the demo
          </ButtonLink>
        </div>
      </div>
    </main>
  );
}
