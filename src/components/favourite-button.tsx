import Link from "next/link";
import { Heart } from "lucide-react";
import { removeFavourite, saveFavourite } from "@/app/favourites/actions";

type FavouriteButtonProps = {
  propertyId: string;
  propertySlug: string;
  isFavourite: boolean;
  authReady: boolean;
  isAuthenticated: boolean;
  returnTo?: string;
  variant?: "card" | "detail" | "remove";
};

export function FavouriteButton({
  propertyId,
  propertySlug,
  isFavourite,
  authReady,
  isAuthenticated,
  returnTo = `/pgs/${propertySlug}`,
  variant = "card",
}: FavouriteButtonProps) {
  if (!authReady) return null;

  const className = [
    "favourite-action",
    `favourite-action-${variant}`,
    isFavourite ? "is-saved" : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (!isAuthenticated) {
    return (
      <Link
        className={className}
        href={`/login?next=${encodeURIComponent(returnTo)}`}
        aria-label="Sign in to save this PG"
      >
        <Heart size={16} aria-hidden="true" />
        <span>Sign in to save</span>
      </Link>
    );
  }

  const action = variant === "remove" ? removeFavourite : isFavourite ? removeFavourite : saveFavourite;

  return (
    <form action={action} className="favourite-action-form">
      <input type="hidden" name="propertyId" value={propertyId} />
      <input type="hidden" name="propertySlug" value={propertySlug} />
      <button
        className={className}
        type="submit"
        aria-label={
          variant === "remove"
            ? "Remove this PG from saved homes"
            : isFavourite
              ? "Remove this PG from saved homes"
              : "Save this PG"
        }
      >
        <Heart
          size={16}
          aria-hidden="true"
          fill={isFavourite ? "currentColor" : "none"}
        />
        <span>
          {variant === "remove"
            ? "Remove"
            : isFavourite
              ? "Saved"
              : "Save"}
        </span>
      </button>
    </form>
  );
}
