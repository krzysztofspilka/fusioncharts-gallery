import { Select as SelectPrimitive } from "@base-ui/react/select";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { cn } from "@/lib/cn";

/** shadcn/ui's Select. */
export const Select = SelectPrimitive.Root;
export const SelectValue = SelectPrimitive.Value;

export function SelectTrigger({ className, children, ...props }: Omit<SelectPrimitive.Trigger.Props, "className"> & { className?: string }) {
  return (
    <SelectPrimitive.Trigger
      className={cn("inline-flex h-9 cursor-pointer items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-sm whitespace-nowrap transition hover:bg-secondary pointer-coarse:h-10", className)}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon render={<ChevronDownIcon className="size-4 text-muted-foreground" />} />
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({ children }: { children: React.ReactNode }) {
  // The list opens inside the card's preview, so it takes the chart theme and still shows in fullscreen.
  const [preview, setPreview] = useState<HTMLElement>();
  const find = useCallback((el: HTMLElement | null) => setPreview(el?.closest<HTMLElement>("[data-chart-area]") ?? undefined), []);
  return (
    <>
      <span ref={find} hidden />
      <SelectPrimitive.Portal container={preview}>
        <SelectPrimitive.Positioner sideOffset={4} alignItemWithTrigger={false} className="z-50">
          <SelectPrimitive.Popup className="max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none">
            <SelectPrimitive.List>{children}</SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </>
  );
}

export function SelectItem({ children, ...props }: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item className="flex min-h-8 cursor-pointer items-center justify-between gap-3 rounded-md px-2 text-sm outline-none data-highlighted:bg-secondary pointer-coarse:min-h-10" {...props}>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator render={<CheckIcon className="size-4" />} />
    </SelectPrimitive.Item>
  );
}
