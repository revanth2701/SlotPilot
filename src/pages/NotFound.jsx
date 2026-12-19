import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import PageShell from "@/components/site/PageShell";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <PageShell>
      <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <div className="mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Compass className="h-8 w-8" aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Error 404</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-primary dark:text-white sm:text-4xl">We can&apos;t find that page</h1>
        <p className="mt-3 text-muted-foreground">The link may be out of date, or the page has moved.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild><Link to="/">Go to the home page</Link></Button>
          <Button asChild variant="outline"><Link to="/visa-start">Visa services</Link></Button>
        </div>
      </main>
    </PageShell>
  );
};

export default NotFound;
