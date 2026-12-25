import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** shadcn/ui's Card, in this site's own spacing and border. */
export const Card = ({ className, ...props }: ComponentProps<"div">) => <div className={cn("flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card py-5 text-sm text-card-foreground", className)} {...props} />;

export const CardHeader = ({ className, ...props }: ComponentProps<"div">) => <div className={cn("grid gap-1 px-5", className)} {...props} />;

export const CardTitle = ({ className, ...props }: ComponentProps<"h3">) => <h3 className={cn("text-base font-semibold", className)} {...props} />;

export const CardDescription = ({ className, ...props }: ComponentProps<"p">) => <p className={cn("text-sm text-muted-foreground", className)} {...props} />;

export const CardContent = ({ className, ...props }: ComponentProps<"div">) => <div className={cn("px-5", className)} {...props} />;
