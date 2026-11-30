import React from "react";

interface SectionHeadingProps {
  title: string;
  id?: string;
}

/** Centered coral title with a thin ornament line under it. */
export function SectionHeading({ title, id }: SectionHeadingProps): React.JSX.Element {
  return (
    <div className="mb-8 flex flex-col items-center gap-2">
      <h2 id={id} className="text-xl font-bold text-brand-500 dark:text-brand-300 sm:text-2xl">
        {title}
      </h2>
      <div className="flex items-center gap-2" aria-hidden="true">
        <span className="h-px w-12 bg-brand-300 dark:bg-brand-500" />
        <span className="size-1.5 rotate-45 bg-brand-500 dark:bg-brand-300" />
        <span className="h-px w-12 bg-brand-300 dark:bg-brand-500" />
      </div>
    </div>
  );
}
