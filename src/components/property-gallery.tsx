"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Images, X } from "lucide-react";

type GalleryPhoto = {
  id: string;
  url: string;
  alt: string;
};

export function PropertyGallery({
  photos,
  propertyName,
}: {
  photos: GalleryPhoto[];
  propertyName: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeIndex !== null && !dialog.open) {
      dialog.showModal();
    } else if (activeIndex === null && dialog.open) {
      dialog.close();
    }
  }, [activeIndex]);

  function movePhoto(direction: -1 | 1) {
    if (activeIndex === null || photos.length < 2) return;
    setActiveIndex((activeIndex + direction + photos.length) % photos.length);
  }

  return (
    <>
      {photos.length > 0 ? (
        <div className="property-gallery" aria-label={`${propertyName} photos`}>
          {photos.slice(0, 5).map((photo, index) => (
            <button
              className={`property-gallery-image property-gallery-image-${index + 1} gallery-photo-button`}
              key={photo.id}
              type="button"
              aria-label={`View photo ${index + 1} of ${photos.length}: ${photo.alt}`}
              onClick={() => setActiveIndex(index)}
              style={{ backgroundImage: `url("${photo.url}")` }}
            >
              {index === 0 && photos.length > 1 && (
                <span className="gallery-photo-count">
                  <Images size={15} aria-hidden="true" />
                  View all {photos.length} photos
                </span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <div className="property-gallery">
          <div className="property-gallery-empty">
            Property photographs haven&apos;t been added yet.
          </div>
        </div>
      )}

      {activeIndex !== null && (
        <dialog
          className="gallery-lightbox"
          ref={dialogRef}
          aria-label={`${propertyName} photo gallery`}
          onClose={() => setActiveIndex(null)}
          onCancel={(event) => {
            event.preventDefault();
            setActiveIndex(null);
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveIndex(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              setActiveIndex(null);
              return;
            }
            if (event.key === "ArrowLeft") movePhoto(-1);
            if (event.key === "ArrowRight") movePhoto(1);
          }}
        >
          <div className="gallery-lightbox-header">
            <span>{propertyName}</span>
            <button
              type="button"
              className="gallery-close-button"
              aria-label="Close photo gallery"
              autoFocus
              onClick={() => setActiveIndex(null)}
            >
              <X size={21} />
            </button>
          </div>
          <div
            className="gallery-lightbox-photo"
            role="img"
            aria-label={photos[activeIndex].alt}
            style={{ backgroundImage: `url("${photos[activeIndex].url}")` }}
          />
          <div className="gallery-lightbox-controls">
            <button
              type="button"
              aria-label="Previous photo"
              disabled={photos.length < 2}
              onClick={() => movePhoto(-1)}
            >
              <ArrowLeft size={18} />
            </button>
            <span>
              Photo {activeIndex + 1} of {photos.length}
            </span>
            <button
              type="button"
              aria-label="Next photo"
              disabled={photos.length < 2}
              onClick={() => movePhoto(1)}
            >
              <ArrowRight size={18} />
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
