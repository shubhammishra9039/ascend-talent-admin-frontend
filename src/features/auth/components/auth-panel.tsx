interface AuthPanelProps {
  title: string;
  description: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}

/** Heading, body and footer shared by the sign-in, forgot and reset pages. */
export function AuthPanel({ title, description, children, footer }: AuthPanelProps) {
  return (
    <section>
      <header className="mb-8 space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{title}</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
      </header>
      {children}
      {footer && <div className="mt-6">{footer}</div>}
    </section>
  );
}
