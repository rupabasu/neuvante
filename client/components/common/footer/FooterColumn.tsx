import React from "react";
import Link from "next/link";

interface FooterLink {
  label: string;
  href?: string;
}

interface FooterColumnProps {
  title: string;
  links?: FooterLink[];
  children?: React.ReactNode;
}

const FooterColumn = ({ title, links, children }: FooterColumnProps) => {
  return (
    <div>
      <h4 className="font-bold mb-6 text-foreground tracking-tight">{title}</h4>
      {links ? (
        <ul className="space-y-3">
          {links.map((link) => (
            <li key={link.label}>
              {link.href ? (
                <Link
                  href={link.href}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors duration-200 flex items-center gap-2 group"
                >
                  <span className="w-0 h-px bg-primary transition-all duration-200 group-hover:w-2" />
                  {link.label}
                </Link>
              ) : (
                <span className="text-sm text-muted-foreground">{link.label}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-sm text-muted-foreground space-y-3">
          {children}
        </div>
      )}
    </div>
  );
};

export default FooterColumn;
