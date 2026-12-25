import { type ReactNode, useId } from "react";
import { useTabs } from "./tabs.hook";

/** One tab with its content. */
export interface Tab {
  /** Unique within the tab row. */
  id: string;
  /** Text on the tab. */
  title: string;
  /** Content shown while the tab is selected. */
  content: ReactNode;
}

/** Props of {@link Tabs}. */
interface TabsProps {
  /** Accessible name of the tab row. */
  label: string;
  /** The tabs in display order; the first is selected at the start. */
  tabs: readonly Tab[];
}

/**
 * Tab row with one visible panel. All panels stay rendered in the same place, so
 * the area is always as high as the largest one and switching never resizes it.
 */
export function Tabs({ label, tabs }: TabsProps) {
  const baseId = useId();
  const { selected, select, listRef, onKeyDown } = useTabs(tabs.length);

  return (
    <>
      <div
        className="tabs"
        role="tablist"
        aria-label={label}
        tabIndex={-1}
        ref={listRef}
        onKeyDown={onKeyDown}
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${baseId}-tab-${tab.id}`}
            aria-controls={`${baseId}-panel-${tab.id}`}
            aria-selected={index === selected}
            tabIndex={index === selected ? 0 : -1}
            onClick={() => select(index)}
          >
            {tab.title}
          </button>
        ))}
      </div>
      <div className="tab-panels">
        {tabs.map((tab, index) => (
          <div
            key={tab.id}
            role="tabpanel"
            id={`${baseId}-panel-${tab.id}`}
            aria-labelledby={`${baseId}-tab-${tab.id}`}
            aria-hidden={index !== selected}
          >
            {tab.content}
          </div>
        ))}
      </div>
    </>
  );
}
