import React from 'react';

export interface MenuItem {
  // Fix: Make label optional as menu separators (isSeparator: true) do not require a label string.
  label?: string;
  onClick?: () => void;
  icon?: React.ReactNode;
  isSeparator?: boolean;
  isHeader?: boolean;
}

interface ContextMenuProps {
  x: number;
  y: number;
  show: boolean;
  onClose: () => void;
  items: MenuItem[];
}

const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, show, onClose, items }) => {
  if (!show) {
    return null;
  }

  return (
    <div
      className="fixed z-[100] bg-white border border-slate-200 rounded-md shadow-xl p-1 min-w-[180px] animate-in fade-in zoom-in-95 duration-100"
      style={{ top: y, left: x }}
      onClick={(e) => {
        e.stopPropagation(); 
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <ul className="space-y-0.5">
        {items.map((item, index) => {
          if (item.isSeparator) {
            return <li key={index}><hr className="my-1 border-slate-200" /></li>;
          }
          if (item.isHeader) {
            return <li key={index} className="text-[10px] uppercase tracking-wider text-slate-400 px-2 py-1 font-bold select-none">{item.label}</li>;
          }
          return (
            <li
              key={index}
              className="flex items-center text-sm text-slate-700 hover:bg-teal-50 hover:text-teal-700 rounded px-2 py-2 cursor-pointer transition-colors"
              onClick={() => {
                item.onClick?.();
                onClose();
              }}
            >
              {item.icon && <span className="mr-2 w-4 h-4 flex items-center justify-center opacity-70 group-hover:opacity-100">{item.icon}</span>}
              <span className="flex-1 font-medium">{item.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default ContextMenu;