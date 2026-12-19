import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/ui";

export function NotFoundPage() {
  return (
    <div className="flex min-h-[55vh] flex-col justify-center">
      <EmptyState
        icon={Compass}
        title="That page does not exist"
        description="The tool you were looking for may have moved. Pick one below, or press Ctrl K to jump to any tool."
      >
        <Link
          to="/"
          className="mt-3 inline-flex h-10 items-center rounded-xl bg-brand px-4 text-sm font-medium text-brand-fg transition-all hover:brightness-110"
        >
          Back to all tools
        </Link>
      </EmptyState>
    </div>
  );
}
