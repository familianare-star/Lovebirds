type Props = {
  latitude?: string | number | null;
  longitude?: string | number | null;
  label?: string | null;
};

export const MapPreview = ({ latitude, longitude, label }: Props) => {
  if (!latitude || !longitude) return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01}%2C${
    lat - 0.01
  }%2C${lng + 0.01}%2C${lat + 0.01}&layer=mapnik&marker=${lat}%2C${lng}`;
  return (
    <div className="overflow-hidden rounded-3xl border border-rose-100 shadow-inner">
      <iframe
        title={label ?? 'Activity location'}
        src={src}
        className="h-64 w-full"
        loading="lazy"
      />
    </div>
  );
};
