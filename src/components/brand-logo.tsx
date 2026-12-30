type BrandLogoProps = {
  className?: string;
};

export function BrandLogo({ className = "h-10 w-10" }: BrandLogoProps) {
  return (
    <span
      role="img"
      aria-label="ProdTrix logo"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold leading-none text-primary-foreground select-none ${className}`}
    >
      P
    </span>
  );
}
