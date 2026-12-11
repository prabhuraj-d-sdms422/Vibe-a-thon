"use client";

import Image, { type ImageLoader } from "next/image";

import { useMessages } from "@/lib/i18n";
import { restaurantMessages, type PhotoId } from "@/lib/i18n/messages/restaurant";
import { cn } from "@/lib/utils";

// Free-licence Unsplash photos (unsplash.com/license). Unsplash's image CDN resizes them and
// picks the format, so the browser loads them from there rather than through Next.js.
const unsplashLoader: ImageLoader = ({ src, width, quality }) =>
  `${src}?auto=format&fit=crop&w=${width}&q=${quality ?? 75}`;

const PHOTOS: ReadonlyArray<{ id: PhotoId; src: string }> = [
  { id: "dining", src: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4" },
  { id: "thali", src: "https://images.unsplash.com/photo-1546833999-b9f581a1996d" },
  { id: "prawns", src: "https://images.unsplash.com/photo-1559742811-822873691df8" },
  { id: "bar", src: "https://images.unsplash.com/photo-1597290282695-edc43d0e7129" },
];

const LEAD_SIZES = "(min-width: 1024px) 416px, calc(100vw - 40px)";
const THUMB_SIZES = "(min-width: 1024px) 136px, calc((100vw - 64px) / 3)";

export function Gallery() {
  const t = useMessages(restaurantMessages);
  return (
    <section aria-labelledby="gallery-title">
      <h2 id="gallery-title" className="sr-only">
        {t.galleryTitle}
      </h2>
      <div className="grid grid-cols-3 gap-x-3 gap-y-4">
        {PHOTOS.map((photo, index) => {
          const lead = index === 0;
          return (
            <figure key={photo.id} className={cn("min-w-0", lead && "col-span-3")}>
              <div
                className={cn(
                  "relative overflow-hidden rounded-[10px] bg-muted",
                  lead ? "aspect-[16/9]" : "aspect-[4/3]",
                )}
              >
                <Image
                  src={photo.src}
                  alt={t.photoAlt[photo.id]}
                  loader={unsplashLoader}
                  fill
                  sizes={lead ? LEAD_SIZES : THUMB_SIZES}
                  className="object-cover"
                />
              </div>
              <figcaption
                className={cn(
                  "mt-1.5 leading-snug text-muted-foreground",
                  lead ? "text-[15px]" : "text-[13px]",
                )}
              >
                {t.photoCaption[photo.id]}
              </figcaption>
            </figure>
          );
        })}
      </div>
      <p className="mt-3 text-[13px] text-muted-foreground">{t.photoCredit}</p>
    </section>
  );
}
