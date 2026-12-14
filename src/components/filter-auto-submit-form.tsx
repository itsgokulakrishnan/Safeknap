"use client";

import type { ChangeEvent, FormHTMLAttributes, ReactNode } from "react";

type FilterAutoSubmitFormProps = Pick<
  FormHTMLAttributes<HTMLFormElement>,
  "action" | "className" | "id"
> & {
  children: ReactNode;
};

export function FilterAutoSubmitForm({
  action,
  children,
  className,
  id,
}: FilterAutoSubmitFormProps) {
  function handleChange(event: ChangeEvent<HTMLFormElement>) {
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    if (
      event.target instanceof HTMLInputElement &&
      event.target.type === "range"
    ) {
      return;
    }

    event.currentTarget.requestSubmit();
  }

  return (
    <form
      action={action}
      className={className}
      id={id}
      method="get"
      onChange={handleChange}
    >
      {children}
    </form>
  );
}
