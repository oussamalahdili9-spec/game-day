"use client";

import { displayHref, useRouterContext } from "../router";

type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string };

/** Stand-in for next/link inside the single-file preview. */
export default function Link({ href, onClick, children, ...rest }: LinkProps) {
  const { navigate } = useRouterContext();
  if (/^(mailto:|tel:|https?:)/.test(href)) {
    return (
      <a href={href} onClick={onClick} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <a
      href={displayHref(href)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        e.preventDefault();
        navigate(href);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
