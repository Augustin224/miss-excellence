import Image from "next/image";

const photos = [
  {
    src: "/images/edition-2025-couronnement.jpg",
    alt: "Couronnement de la Miss Guinée-Ghana 2025 et de ses dauphines",
    caption: "Le couronnement de la Miss et de ses dauphines.",
  },
  {
    src: "/images/edition-2025-dotations.jpg",
    alt: "Remise des dotations aux lauréates de l'édition 2025",
    caption: "La remise des dotations aux lauréates.",
  },
  {
    src: "/images/edition-2025-finalistes.jpg",
    alt: "Finalistes de l'édition 2025 sur scène",
    caption: "Les finalistes sur scène, édition 2025.",
  },
];

export function EditionGallery() {
  return (
    <>
      <div className="-mx-5 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0">
        {photos.map((photo, index) => (
          <figure
            key={photo.src}
            data-reveal
            className={`group w-[82%] shrink-0 snap-center border border-sand bg-cream/60 sm:w-auto ${index === 1 ? "d1" : index === 2 ? "d2" : ""}`}
          >
            <div className="relative aspect-[4/3] overflow-hidden">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 640px) 33vw, 100vw"
                loading="eager"
                className="object-cover transition duration-700 group-hover:scale-[1.04]"
              />
            </div>
            <figcaption className="px-4 py-3 text-sm text-ink-soft">{photo.caption}</figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-3 text-xs text-ink-muted">Photos : édition 2025 — @MAMBAS_PROD.</p>
    </>
  );
}
