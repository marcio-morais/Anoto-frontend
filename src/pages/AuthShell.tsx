import type { FormEventHandler, ReactNode } from "react";
import Logo from "../Logo";

/** Shared frame for the signed-out screens: gradient background, card, logo and tagline. */
export default function AuthShell({
  onSubmit,
  children,
  tagline = "Seu caderninho de gastos.",
}: {
  onSubmit?: FormEventHandler<HTMLFormElement>;
  children: ReactNode;
  tagline?: string;
}) {
  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={onSubmit}>
        <div className="auth-brand">
          <Logo size={64} />
          <h1>Anotô</h1>
          <p className="muted">{tagline}</p>
        </div>
        {children}
      </form>
    </div>
  );
}
