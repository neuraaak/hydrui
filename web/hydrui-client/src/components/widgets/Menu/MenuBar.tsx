import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  MenuBarMenu,
  MenuItem,
  useContextMenuStore,
} from "@/store/contextMenuStore";

import MenuList from "./MenuList";
import "./index.css";

interface MenuBarItemProps {
  label: string;
  items: MenuItem[];
  isOpen: boolean;
  onMouseEnter: () => void;
  onClick: () => void;
}

const MenuBarItem: React.FC<MenuBarItemProps> = ({
  label,
  items,
  isOpen,
  onMouseEnter,
  onClick,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({
    position: "fixed",
    opacity: 0,
  });
  const [wasOpenedByKeyboard, setWasOpenedByKeyboard] = useState(false);
  const [activeSubmenuPath, setActiveSubmenuPath] = useState<string[]>([]);

  // Calculate menu position when opened
  useEffect(() => {
    if (isOpen && menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      const { innerHeight } = window;

      setMenuStyle({
        position: "fixed",
        left: rect.left,
        top: rect.bottom,
        opacity: 1,
        maxHeight: `${innerHeight - rect.bottom}px`,
      });
    }

    if (!isOpen) {
      setActiveSubmenuPath([]);
    }
  }, [isOpen]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (
        event.key === "Enter" ||
        event.key === " " ||
        event.key === "ArrowDown"
      ) {
        setWasOpenedByKeyboard(true);
        onClick();
      }
    },
    [onClick],
  );

  const handleClick = useCallback(() => {
    setWasOpenedByKeyboard(false);
    onClick();
  }, [onClick]);

  return (
    <div
      ref={menuRef}
      className={`menu-bar-item ${isOpen ? "active" : ""}`}
      onMouseEnter={onMouseEnter}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {label}
      {isOpen && (
        <div className="submenu visible" style={menuStyle}>
          <MenuList
            items={items}
            level={0}
            parentPath={[]}
            activeSubmenuPath={activeSubmenuPath}
            setActiveSubmenuPath={setActiveSubmenuPath}
            wasOpenedByKeyboard={wasOpenedByKeyboard}
          />
        </div>
      )}
    </div>
  );
};

interface MenuBarProps {
  menus: MenuBarMenu[];
  children?: React.ReactNode;
}

const MenuBar: React.FC<MenuBarProps> = ({ menus, children }) => {
  const {
    isOpen: isContextMenuOpen,
    actions: { closeMenu },
  } = useContextMenuStore();
  const [activeMenu, setActiveMenu] = useState<number | null>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (activeMenu !== null) {
        const target = event.target as HTMLElement;
        if (!target.closest(".menu-bar")) {
          setActiveMenu(null);
        }
      }
    };

    if (activeMenu !== null) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [activeMenu]);

  // Close menu when context menu opens
  useEffect(() => {
    if (isContextMenuOpen) {
      setActiveMenu(null);
    }
  }, [isContextMenuOpen]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (activeMenu === null) return;

      const calcPrevMenu = (prev: number | null) =>
        prev === null || prev === 0 ? menus.length - 1 : prev - 1;
      const calcNextMenu = (next: number | null) =>
        next === null ? 0 : (next + 1) % menus.length;

      switch (event.key) {
        case "Escape":
          event.preventDefault();
          setActiveMenu(null);
          break;
        case "ArrowLeft":
          event.preventDefault();
          setActiveMenu(calcPrevMenu);
          break;
        case "ArrowRight":
          event.preventDefault();
          setActiveMenu(calcNextMenu);
          break;
        case "ArrowDown":
          // Let the MenuList handle this
          event.preventDefault();
          break;
      }
    };

    if (activeMenu !== null) {
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeMenu, menus.length]);

  const handleMenuClick = useCallback(
    (index: number) => {
      // Toggle menu when clicking
      setActiveMenu(activeMenu === index ? null : index);
      // Close any open context menu
      if (isContextMenuOpen) {
        closeMenu();
      }
    },
    [activeMenu, isContextMenuOpen, closeMenu],
  );

  const handleMenuHover = useCallback(
    (index: number) => {
      // Only switch menus if one is already open
      if (activeMenu !== null) {
        setActiveMenu(index);
      }
    },
    [activeMenu, setActiveMenu],
  );

  return (
    <div className="menu-bar">
      <svg className="menu-bar-logo" viewBox="46 48 412 412" aria-hidden="true">
        <defs>
          <clipPath id="menu-bar-logo-beak">
            <path d="M262 206C160 178 62 220 52 340C51 356 68 360 78 347C112 306 180 312 262 330Q282 268 262 206Z" />
          </clipPath>
        </defs>
        <path
          d="M318 62C318 62 452 206 452 312A134 134 0 0 1 184 312C184 206 318 62 318 62Z"
          fill="#5b9bff"
        />
        <path
          d="M214 230C260 206 356 214 356 296C356 362 300 404 226 409A134 134 0 0 1 184 312C184 286 196 258 214 230Z"
          fill="#f4f7fc"
        />
        <g clipPath="url(#menu-bar-logo-beak)">
          <rect width="280" height="380" fill="#ff9f2e" />
          <path d="M40 390C80 300 160 268 280 272V390Z" fill="#f4702a" />
          <path d="M0 180H122C96 230 94 290 118 380H0Z" fill="#3a4a6b" />
        </g>
        <circle cx="306" cy="264" r="22" fill="#0e1218" />
      </svg>
      {menus.map((menu, index) => (
        <MenuBarItem
          data-menu-item={index}
          key={menu.label}
          label={menu.label}
          items={menu.items}
          isOpen={activeMenu === index}
          onMouseEnter={() => handleMenuHover(index)}
          onClick={() => handleMenuClick(index)}
        />
      ))}
      {children && <div className="menu-bar-actions">{children}</div>}
    </div>
  );
};

export default MenuBar;
