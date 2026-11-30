import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, ZoomIn } from "lucide-react";

interface ProductImageThumbnailProps {
  src: string;
  alt: string;
  caption?: string;
  subcaption?: string;
  fit?: "cover" | "contain";
  aspectClass?: string;
  sizeClass?: string;
  className?: string;
  badgeText?: string;
}

export default function ProductImageThumbnail({
  src,
  alt,
  caption,
  subcaption,
  fit = "cover",
  aspectClass = "aspect-[4/3]",
  sizeClass = "w-[100px] sm:w-[120px] md:w-[132px]",
  className = "",
  badgeText
}: ProductImageThumbnailProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const openModal = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    setIsOpen(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsVisible(true);
      });
    });
  };

  const closeModal = (e?: React.MouseEvent | KeyboardEvent) => {
    if (e && "stopPropagation" in e) {
      e.stopPropagation();
    }
    setIsVisible(false);
    window.setTimeout(() => {
      setIsOpen(false);
    }, 180);
  };

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const modalContent = isOpen
    ? createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={caption || alt}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeModal(e);
            }
          }}
          className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs transition-opacity duration-200 ${
            isVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          {/* Close button in top-right corner */}
          <button
            type="button"
            onClick={(e) => closeModal(e)}
            aria-label="Fechar imagem ampliada"
            className="fixed top-3 right-3 sm:top-5 sm:right-5 z-[10000] w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 active:scale-95 text-white border border-white/25 backdrop-blur-md flex items-center justify-center transition-all duration-150 cursor-pointer shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Centered image container — clicking outside image closes */}
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                closeModal(e);
              }
            }}
            className={`relative max-w-[94vw] max-h-[90vh] flex flex-col items-center justify-center transition-all duration-200 ${
              isVisible ? "scale-100 opacity-100" : "scale-95 opacity-0"
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative rounded-2xl overflow-hidden bg-neutral-950/60 border border-white/15 shadow-2xl p-1 sm:p-1.5"
            >
              <img
                src={src}
                alt={alt}
                className="block max-w-[90vw] max-h-[76vh] sm:max-h-[82vh] w-auto h-auto object-contain rounded-xl select-none"
                referrerPolicy="no-referrer"
              />
            </div>

            {(caption || alt) && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-2.5 px-4 py-1.5 rounded-xl bg-black/65 border border-white/15 backdrop-blur-md text-center max-w-[90vw]"
              >
                <p className="text-xs sm:text-sm font-bold text-white leading-snug">
                  {caption || alt}
                </p>
                {subcaption && (
                  <p className="text-[11px] text-white/75 font-medium mt-0.5 leading-snug">
                    {subcaption}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.stopPropagation();
          }
        }}
        title={`Ampliar foto: ${caption || alt}`}
        aria-label={`Ampliar imagem: ${caption || alt}`}
        className={`group/thumb relative shrink-0 ${sizeClass} ${aspectClass} rounded-xl overflow-hidden border border-pink-200/80 ${
          fit === "contain" ? "bg-white p-1" : "bg-pink-50"
        } shadow-2xs hover:shadow-md hover:border-pink-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 transition-all duration-200 cursor-zoom-in block ${className}`}
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className={`w-full h-full ${
            fit === "contain" ? "object-contain rounded-lg" : "object-cover object-center"
          } transition-transform duration-300 group-hover/thumb:scale-105`}
          referrerPolicy="no-referrer"
        />

        {badgeText && (
          <span className="absolute top-1.5 left-1.5 bg-white/90 backdrop-blur-xs text-pink-700 text-[9px] font-black px-1.5 py-0.5 rounded-md border border-pink-100 shadow-2xs pointer-events-none">
            {badgeText}
          </span>
        )}

        <span
          aria-hidden="true"
          className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-lg bg-black/55 group-hover/thumb:bg-pink-600 text-white backdrop-blur-xs flex items-center justify-center shadow-sm transition-colors duration-150 pointer-events-none"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </span>
      </button>

      {modalContent}
    </>
  );
}
