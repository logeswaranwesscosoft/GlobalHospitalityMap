import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 text-center">
      <h1 className="text-6xl font-bold text-red-900">404</h1>
      <p className="mt-2 text-lg text-muted-foreground">Page not found</p>
      <Button className="mt-6" render={<Link to="/" />}>
        Go Home
      </Button>
    </div>
  );
}
