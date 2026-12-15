import type * as React from "react";
import { cn } from "../lib/cn.ts";

export function DemoGroup({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-16", className)}>
      <div className="flex flex-col gap-4">
        <h3 className="text-heading-sm text-fg-default">{title}</h3>
        {description ? <p className="max-w-[64ch] text-body-sm text-fg-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function DemoStack({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-40", className)}>{children}</div>;
}
