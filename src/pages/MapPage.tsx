import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Map } from "lucide-react";

export default function MapPage() {
  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center gap-2 border-b px-6 py-3">
        <Map className="h-5 w-5 text-red-700" />
        <h1 className="text-lg font-semibold">Map View</h1>
      </header>

      <div className="flex flex-1">
        {/* Sidebar */}
        <aside className="w-80 overflow-y-auto border-r p-4">
          <h2 className="mb-3 font-medium">Nearby Venues</h2>
          <p className="text-sm text-muted-foreground">
            Select a location on the map to see nearby venues.
          </p>
        </aside>

        {/* Map placeholder */}
        <main className="flex flex-1 items-center justify-center bg-slate-100">
          <Card className="max-w-md text-center">
            <CardHeader>
              <CardTitle>Map Coming Soon</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                The interactive map will be integrated here. Connect a map
                provider (e.g.&nbsp;Leaflet, Mapbox, Google Maps) to display
                venues.
              </p>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}

