import { CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

interface SectionHeaderProps {
  icon: React.ElementType;
  title: string;
  description?: string;
}

export function SectionHeader({
  icon: Icon,
  title,
  description,
}: SectionHeaderProps) {
  return (
    <CardHeader className="pb-0">
      <div className="flex items-center gap-2">
        <div className="flex size-7 items-center justify-center rounded-md bg-gray-200">
          <Icon className="size-3.5 text-gray-600" />
        </div>
        <div>
          <CardTitle className="text-sm">{title}</CardTitle>
          {description && (
            <CardDescription className="text-xs mt-0">
              {description}
            </CardDescription>
          )}
        </div>
      </div>
    </CardHeader>
  );
}
