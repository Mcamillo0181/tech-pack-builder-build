import React from 'react';
import { GarmentOption } from '../types/techPack';

interface GarmentIconProps {
  garment: GarmentOption;
  className?: string;
}

export const GarmentIcon: React.FC<GarmentIconProps> = ({ garment, className = 'w-9 h-9' }) => {
  switch (garment) {
    case 'Tee':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M17 8C19 11 29 11 31 8L41 13L38 22L33 20V40H15V20L10 22L7 13L17 8Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19 8.8C21.2 12.2 26.8 12.2 29 8.8"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'Long sleeve':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M17 8C19 11 29 11 31 8L42 13L44 33L38 34L35 20V40H13V20L10 34L4 33L6 13L17 8Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4.5 30.5H10.5M37.5 30.5H43.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'Hoodie':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 11C16 6.5 20 4.5 24 4.5C28 4.5 32 6.5 32 11L41 15L43 34L37 35L34 21V41H14V21L11 35L5 34L7 15L16 11Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M18 11.5C20 14 28 14 30 11.5M18 28H30L31.5 35H16.5L18 28ZM21.5 14V20M26.5 14V20"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'Sweatpants':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M14 7H34L36 40H27.5L24 21L20.5 40H12L14 7Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13.8 11.5H34.2M22.5 11.5V16M25.5 11.5V16M12.3 37.5H20.8M27.2 37.5H35.7"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'Pants':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M14 7H34L36 41H27.5L24 20.5L20.5 41H12L14 7Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13.8 11.5H34.2M24 7V15M18 7V11.5M30 7V11.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};
