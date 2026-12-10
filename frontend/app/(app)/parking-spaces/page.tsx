import type { Metadata } from "next";
import { ParkingMap } from "./parking-map";

export const metadata: Metadata = {
  title: "Parking Spaces",
};

export default function ParkingSpacesPage() {
  // xl:min-h-0 caps the page at the screen height, so the lot and the panel fill it instead of growing with the history list.
  return (
    <main className="flex w-full flex-1 flex-col px-4 py-6 lg:px-8 xl:min-h-0">
      <div>
        <h1 className="text-2xl font-bold">Parking Spaces</h1>
        <p className="mt-1 text-sm text-base-content/70">Where each tenant&apos;s vehicle is parked. Drag a vehicle to another space to move it.</p>
      </div>
      <ParkingMap />
    </main>
  );
}
